-- PWA-WL. Apply exactly once after authorization, as postgres. No changes to push_campaigns DDL.
begin;
set local lock_timeout = '3s';
set local statement_timeout = '15s';

create table public.push_dispatch_locks (
  onesignal_app_id uuid primary key,
  version bigint not null default 0 check (version >= 0),
  open_campaign_id uuid,
  updated_at timestamptz not null default now()
);
alter table public.push_dispatch_locks enable row level security;
-- Override the project's default ACLs locally. No client policies or global ACL changes.
revoke all on public.push_dispatch_locks from public, anon, authenticated, service_role;
grant select, insert (onesignal_app_id), update (version, open_campaign_id, updated_at)
  on public.push_dispatch_locks to service_role;

-- Decimal text avoids loss of bigint precision in JSON clients. Absent row = initial state.
create function public.push_dispatch_state(p_app uuid)
returns text language sql stable security invoker set search_path = '' as $$
  select case when p_app is null or l.open_campaign_id is not null then 'busy'
              else coalesce(l.version, 0)::text end
  from (select 1) seed left join public.push_dispatch_locks l on l.onesignal_app_id = p_app;
$$;

create function public.reserve_push_dispatch(
  p_app uuid, p_expected bigint, p_campaign uuid, p_tenant text,
  p_title text, p_message text, p_url text, p_count integer
) returns boolean language plpgsql security invoker set search_path = '' set lock_timeout = '3s' as $$
begin
  if p_app is null or p_expected is null or p_expected < 0 or p_campaign is null
     or nullif(btrim(p_tenant), '') is null or p_tenant <> lower(btrim(p_tenant))
     or p_count is null or p_count not between 1 and 10000 then
    raise exception 'invalid dispatch scope' using errcode = '22023';
  end if;

  insert into public.push_dispatch_locks (onesignal_app_id)
    values (p_app) on conflict (onesignal_app_id) do nothing;

  update public.push_dispatch_locks
    set version = version + 1, open_campaign_id = p_campaign, updated_at = clock_timestamp()
    where onesignal_app_id = p_app and version = p_expected and open_campaign_id is null;
  if not found then return false; end if;

  -- Fail closed on legacy pending campaigns. The row above serializes participating writers.
  if exists (select 1 from public.push_campaigns where target_type = 'all' and status = 'created'
             and lower(btrim(onesignal_app_id)) = p_app::text) then
    raise exception 'pending dispatch' using errcode = 'P5401';
  end if;
  -- Any error (including duplicate UUID) rolls back the lock and version in this same RPC.
  insert into public.push_campaigns
    (id, tenant_domain, onesignal_app_id, target_type, status, title, message, target_url, recipient_count)
    values (p_campaign, p_tenant, p_app::text, 'all', 'created', p_title, p_message, p_url, p_count);
  return true;
end;
$$;

create function public.release_push_dispatch(p_app uuid, p_campaign uuid, p_tenant text)
returns boolean language plpgsql security invoker set search_path = '' set lock_timeout = '3s' as $$
begin
  update public.push_dispatch_locks l
    set open_campaign_id = null, updated_at = clock_timestamp()
    where l.onesignal_app_id = p_app and l.open_campaign_id = p_campaign
      and exists (select 1 from public.push_campaigns c where c.id = p_campaign
        and c.onesignal_app_id = p_app::text and c.tenant_domain = p_tenant and c.target_type = 'all'
        and (c.status = 'failed' or (c.status = 'sent' and c.sent_at is not null
             and nullif(btrim(c.onesignal_notification_id), '') is not null)));
  return found;
end;
$$;

revoke all on function public.push_dispatch_state(uuid),
  public.reserve_push_dispatch(uuid,bigint,uuid,text,text,text,text,integer),
  public.release_push_dispatch(uuid,uuid,text) from public, anon, authenticated, service_role;
grant execute on function public.push_dispatch_state(uuid),
  public.reserve_push_dispatch(uuid,bigint,uuid,text,text,text,text,integer),
  public.release_push_dispatch(uuid,uuid,text) to service_role;
commit;
