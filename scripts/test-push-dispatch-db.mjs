// Manual only. Supabase CLI 3.5+ with an existing authenticated PWA-WL profile.
// No OneSignal, application imports, subscriptions or credentials in arguments.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { pathToFileURL } from "node:url";

const execute = promisify(execFile);
async function cli(args) {
  try {
    const { stdout } = await execute(process.env.SUPABASE_CLI_BIN || "supabase", [...args, "-o", "json"], {
      windowsHide: true, timeout: 45000,
    });
    return JSON.parse(stdout);
  } catch (error) {
    // Never echo raw SQL, command lines, environment or connection details.
    const code = error.stderr?.match(/SQLSTATE[ :]+([0-9A-Z]{5})/)?.[1] || error.code || "invalid output";
    throw new Error("Supabase CLI failure: " + code);
  }
}

export function fixture() {
  const run = randomUUID();
  const app = randomUUID(), second = randomUUID();
  const ids = Array.from({ length: 20 }, () => randomUUID());
  const otherId = randomUUID();
  const tenant = "dispatch-" + run + ".invalid", alias = "alternate-" + run + ".invalid";
  const marker = "synthetic-" + run;
  const scopes = "('" + app + "','" + second + "')";
  const domain = i => i % 2 ? alias : tenant;
  const reserve = (scope, id, version, brand = tenant) =>
    `public.reserve_push_dispatch('${scope}',${version},'${id}','${brand}','${marker}','synthetic','https://example.invalid/',1)`;
  const release = (scope, id, brand) => `public.release_push_dispatch('${scope}','${id}','${brand}')`;
  const matches = (scope, id, brand) => `id='${id}' and onesignal_app_id='${scope}' and tenant_domain='${brand}'
    and title='${marker}' and message='synthetic' and target_url='https://example.invalid/'
    and target_type='all' and recipient_count=1 and onesignal_notification_id is null and sent_at is null`;
  const absent = `not exists (select 1 from public.app_settings where lower(btrim(onesignal_app_id)) in ${scopes}
    or tenant_domain in ('${tenant}','${alias}'))`;
  const inventory = `select (select count(*)::int from public.push_campaigns where
      lower(btrim(onesignal_app_id)) in ${scopes} or tenant_domain in ('${tenant}','${alias}')
      or id in ('${[...ids, otherId].join("','")}')) campaigns,
    (select count(*)::int from public.push_dispatch_locks where onesignal_app_id in ${scopes}) locks,
    ${absent} as unused`;
  const conflict = owner => `do $$
    declare violated text;
    begin
      begin
        perform ${reserve(app,owner,1)};
        raise exception 'expected duplicate campaign PK';
      exception when unique_violation then
        get stacked diagnostics violated = constraint_name;
        if violated is distinct from 'push_campaigns_pkey' then raise; end if;
      end;
    end; $$;
    select version::text as version, open_campaign_id is null as free, updated_at::text as stamp
    from public.push_dispatch_locks where onesignal_app_id='${app}';`;
  const cleanup = i => `do $$
    declare affected integer;
    begin
      if not (${absent}) then raise exception 'scope reused'; end if;
      delete from public.push_campaigns where status='failed' and
        ((${matches(app,ids[i],domain(i))}) or (${matches(second,otherId,tenant)}));
      get diagnostics affected = row_count;
      if affected <> 2 then raise exception 'campaign mismatch'; end if;
      delete from public.push_dispatch_locks where onesignal_app_id in ${scopes} and version=1
        and open_campaign_id is null and not exists (select 1 from public.push_campaigns
          where lower(btrim(onesignal_app_id)) in ${scopes});
      get diagnostics affected = row_count;
      if affected <> 2 then raise exception 'lock mismatch'; end if;
      if exists (select 1 from (${inventory}) counts where campaigns <> 0 or locks <> 0 or not unused)
        then raise exception 'synthetic residue'; end if;
    end; $$;
    ${inventory};`;
  const race = (i, start, probe) => `with gate as materialized (
      select pg_sleep(greatest(0, ${start} / 1000.0 - extract(epoch from clock_timestamp()))::double precision)
    ), attempt as materialized (
      select pg_backend_pid() pid, extract(epoch from statement_timestamp())::float8 started,
        ${probe ? "true" : reserve(app,ids[i],0,domain(i))} won from gate
    ) select pid, started, won, extract(epoch from clock_timestamp())::float8 finished
      from attempt, lateral pg_sleep(case when attempt.won then 0.3 else 0 end)`;
  return { run, app, second, ids, otherId, tenant, alias, domain, reserve, release, matches, inventory, conflict, cleanup, race };
}

async function main() {
  const mode = process.argv[2];
  assert.ok(!process.env.CI && process.argv.length === 3 && ["--probe-pwa-wl","--authorized-pwa-wl"].includes(mode));
  const probe = mode === "--probe-pwa-wl";
  const projects = (await cli(["projects","list"])).filter(p => p.name === "PWA-WL");
  assert.equal(projects.length, 1);
  const project = projects[0];
  assert.ok(project.status === "ACTIVE_HEALTHY" && /^[a-z]{20}$/.test(project.id));
  async function sql(statement, backend = true, rollback = false) {
    const query = `begin; set local statement_timeout='15s'; ${backend ? "set local role service_role;" : ""}
      ${statement}; ${rollback ? "rollback" : "commit"};`;
    const result = await cli(["db","query","--remote=" + project.id,"--yes",query]);
    assert.equal(result.rows?.length, 1);
    return result.rows[0];
  }
  const f = fixture();
  const { run, app, second, ids, otherId, tenant, domain, reserve, release } = f;
  const cap = await sql(`select current_user='postgres' and exists
    (select 1 from public.app_settings where tenant_domain='pwa.app-bigpix.com') as correct,
    current_setting('max_connections')::int - current_setting('superuser_reserved_connections')::int
      - current_setting('reserved_connections')::int - count(*)::int as free
    from pg_stat_activity where backend_type='client backend'`, false);
  console.log("Capacity", cap);
  assert.ok(cap.correct && cap.free >= 25);
  const empty = { campaigns: 0, locks: 0, unused: true };
  if (!probe) {
    console.log("Synthetic manifest", JSON.stringify({ run, app, second, ids, otherId }));
    const security = await sql(`select
      (select relrowsecurity from pg_class where oid='public.push_dispatch_locks'::regclass)
      and not exists (select from pg_policy where polrelid='public.push_dispatch_locks'::regclass)
      and not exists (select from pg_roles where rolname in ('anon','authenticated') and
        (has_any_column_privilege(rolname,'public.push_dispatch_locks','SELECT,INSERT,UPDATE,REFERENCES')
         or has_table_privilege(rolname,'public.push_dispatch_locks','DELETE,TRUNCATE,TRIGGER')
         or has_function_privilege(rolname,'public.push_dispatch_state(uuid)','EXECUTE')
         or has_function_privilege(rolname,'public.release_push_dispatch(uuid,uuid,text)','EXECUTE')
         or has_function_privilege(rolname,'public.reserve_push_dispatch(uuid,bigint,uuid,text,text,text,text,integer)','EXECUTE')))
      as ok`, false);
    assert.equal(security.ok,true);
    const before = await sql(f.inventory, false);
    console.log("Before", before);
    assert.deepEqual(before, empty);
  }
  const { start } = await sql("select floor(extract(epoch from clock_timestamp())*1000)::bigint + 7500 as start");
  assert.ok(Number.isSafeInteger(start));
  const results = await Promise.allSettled(ids.map((_, i) => sql(f.race(i,start,probe))));
  const errors = results.flatMap((r,i) => r.status === "rejected" ? [{i, error:r.reason.message}] : []);
  assert.deepEqual(errors, []);
  const rows = results.map(r => r.value);
  const sessions = new Set(rows.map(r=>r.pid)).size;
  const overlap = Math.min(...rows.map(r=>r.finished)) - Math.max(...rows.map(r=>r.started));
  const wins = rows.flatMap((r,i)=>r.won === true ? [i] : []);
  const conflicts = rows.filter(r=>r.won === false).length;
  console.log({ sessions, overlap, wins, conflicts });
  assert.equal(sessions,20);
  assert.ok(overlap > 0);
  if (probe) return;
  assert.equal(wins.length,1);
  assert.equal(conflicts,19);
  const i = wins[0], owner = ids[i], brand = domain(i);
  console.log("Winner", owner, brand);
  async function expect(expression, expected) {
    assert.equal((await sql("select " + expression + " as result")).result, expected);
  }
  await expect(`public.push_dispatch_state('${app}')`, "busy");
  await expect(release(app,owner,brand),false);
  await expect(reserve(app,ids[(i + 1) % ids.length],1,domain(i + 1)),false);
  await expect(reserve(second,otherId,0),true);
  await expect(release(second,owner,brand),false);
  const during = await sql(f.inventory,false);
  console.log("During", during);
  assert.deepEqual(during, { ...empty, campaigns: 2, locks: 2 });
  for (const [scope,id,name] of [[app,owner,brand],[second,otherId,tenant]]) {
    const changed = await sql(`update public.push_campaigns set status='failed'
      where ${f.matches(scope,id,name)} and status='created' returning true as ok`);
    assert.equal(changed.ok,true);
    await expect(release(scope,randomUUID(),name),false);
    await expect(release(scope,id,name === tenant ? f.alias : tenant),false);
    await expect(release(scope,id,name),true);
    await expect(release(scope,id,name),false);
    await expect(`public.push_dispatch_state('${scope}')`, "1");
  }
  console.log("PASS independent apps, pending, ownership, release, version");
  const unusedId = ids[(i + 1) % ids.length];
  await expect(reserve(app,unusedId,0),false);
  const snapshot = await sql(`select version::text as version, open_campaign_id is null as free, updated_at::text as stamp
    from public.push_dispatch_locks where onesignal_app_id='${app}'`);
  assert.ok(snapshot.free && snapshot.version === "1");
  assert.deepEqual(await sql(f.conflict(owner)),snapshot);
  assert.deepEqual(await sql(f.inventory,false),during);
  assert.equal((await sql("select " + reserve(app,unusedId,1) + " as ok",true,true)).ok,true);
  await expect(`public.push_dispatch_state('${app}')`, "1");
  console.log("PASS stale version, rollback after campaign PK conflict, fresh reservation rollback");
  assert.deepEqual(await sql(f.cleanup(i),false),empty);
  const after = await sql(f.inventory,false);
  console.log("After", after);
  assert.deepEqual(after,empty);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
