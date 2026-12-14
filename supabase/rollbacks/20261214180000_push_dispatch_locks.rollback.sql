-- Only after disabling every participating writer and draining outstanding requests.
-- Do not re-enable previously issued confirmations after a reinstall. Rotate the signing key.
begin;
set local lock_timeout = '3s';
lock table public.push_dispatch_locks in access exclusive mode;
do $$
begin
  if exists (select 1 from public.push_dispatch_locks where open_campaign_id is not null)
     or exists (select 1 from public.push_campaigns where status = 'created' and target_type = 'all') then
    raise exception 'Reconcile open dispatches first';
  end if;
end;
$$;
drop function public.release_push_dispatch(uuid,uuid,text);
drop function public.reserve_push_dispatch(uuid,bigint,uuid,text,text,text,text,integer);
drop function public.push_dispatch_state(uuid);
drop table public.push_dispatch_locks;
commit;
