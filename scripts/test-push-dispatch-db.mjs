// Manual only. Never invoked by CI. No app imports, HTTP clients or OneSignal operations.
// Use a preconfigured psql connection to PWA-WL as postgres. No secrets in arguments or output.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { spawn } from "node:child_process";

if (process.argv.length !== 3 || process.argv[2] !== "--authorized-pwa-wl" || process.env.CI) {
  throw new Error("Manual PWA-WL approval required");
}
const run = randomUUID();
const app = randomUUID();
const second = randomUUID();
const tenant = "dispatch-" + run + ".invalid";
const alias = "alternate-" + run + ".invalid";
const ids = Array.from({ length: 20 }, () => randomUUID());
const otherId = randomUUID();
const marker = "synthetic-" + run;
console.log("Synthetic run", run, "scopes", app, second);

function sql(statement, asBackend = true) {
  return new Promise((resolve, reject) => {
    const child = spawn("psql", ["-X", "-w", "-qAt", "-v", "ON_ERROR_STOP=1"], {
      stdio: ["pipe", "pipe", "ignore"], windowsHide: true,
      env: { ...process.env, PGCONNECT_TIMEOUT: "10", PGAPPNAME: marker },
    });
    let result = "";
    child.stdout.on("data", data => { result += data; });
    child.on("error", () => reject(new Error("Cannot start psql")));
    child.on("close", code => code === 0 ? resolve(result.trim()) : reject(new Error("SQL failed. Inspect synthetic run.")));
    child.stdin.on("error", () => reject(new Error("Cannot submit SQL")));
    child.stdin.end("set statement_timeout = '15s';\n" + (asBackend ? "set role service_role;\n" : "") + statement);
  });
}

const scopes = "('" + app + "','" + second + "')";
const start = await sql(`
  select current_user='postgres' and exists (
    select 1 from public.app_settings where tenant_domain='pwa.app-bigpix.com'
  ) and not exists (select 1 from public.app_settings where lower(btrim(onesignal_app_id)) in ${scopes}
     or tenant_domain in ('${tenant}','${alias}'))
    and not exists (select 1 from public.push_campaigns where lower(btrim(onesignal_app_id)) in ${scopes})
    and not exists (select 1 from public.push_dispatch_locks where onesignal_app_id in ${scopes})
    and (select relrowsecurity from pg_class where oid='public.push_dispatch_locks'::regclass)
    and not exists (select from pg_policy where polrelid='public.push_dispatch_locks'::regclass)
    and not exists (select from pg_roles where rolname in ('anon','authenticated') and
      (has_any_column_privilege(rolname,'public.push_dispatch_locks','SELECT,INSERT,UPDATE,REFERENCES')
       or has_table_privilege(rolname,'public.push_dispatch_locks','DELETE,TRUNCATE,TRIGGER')
       or has_function_privilege(rolname,'public.push_dispatch_state(uuid)','EXECUTE')
       or has_function_privilege(rolname,'public.release_push_dispatch(uuid,uuid,text)','EXECUTE')
       or has_function_privilege(rolname,'public.reserve_push_dispatch(uuid,bigint,uuid,text,text,text,text,integer)','EXECUTE')));`, false);
assert.equal(start, "t");

function reserve(scope, id, version, domain = tenant) {
  return `public.reserve_push_dispatch('${scope}',${version},'${id}','${domain}','${marker}','synthetic','https://example.invalid/',1)`;
}
function release(scope, id, domain = tenant) {
  return `public.release_push_dispatch('${scope}','${id}','${domain}')`;
}
const tenantFor = i => i % 2 ? alias : tenant;
// Independent sessions, alternating two synthetic domains on a single App ID.
const attempts = await Promise.allSettled(ids.map((id, i) =>
  sql(`begin; select ${reserve(app,id,0,tenantFor(i))}; select pg_sleep(0.2); commit;`)));
assert.ok(attempts.every(r => r.status === "fulfilled" && ["t","f"].includes(r.value)));
const winners = attempts.flatMap((r,i) => r.value === "t" ? [i] : []);
assert.equal(winners.length, 1);
const i = winners[0], owner = ids[i], domain = tenantFor(i);
assert.equal(await sql(`select public.push_dispatch_state('${app}');`), "busy");
assert.equal(await sql(`select ${release(app,owner,domain)};`), "f");
assert.equal(await sql(`select ${reserve(second,otherId,0)};`), "t");
assert.equal(await sql(`select ${release(second,owner,domain)};`), "f");

for (const [scope,id,brand] of [[app,owner,domain],[second,otherId,tenant]]) {
  assert.equal(await sql(`update public.push_campaigns set status='failed'
    where id='${id}' and onesignal_app_id='${scope}' and tenant_domain='${brand}'
      and title='${marker}' and status='created' returning true;`), "t");
  assert.equal(await sql(`select ${release(scope,randomUUID(),brand)};`), "f");
  assert.equal(await sql(`select ${release(scope,id,brand === tenant ? alias : tenant)};`), "f");
  assert.equal(await sql(`select ${release(scope,id,brand)};`), "t");
  assert.equal(await sql(`select ${release(scope,id,brand)};`), "f");
}
assert.equal(await sql(`select ${reserve(app,randomUUID(),0)};`), "f");
// Simulate a campaign PK conflict after the lock update. Catch only that SQLSTATE.
assert.equal(await sql(`do $$
  begin
    perform ${reserve(app,owner,1)};
    raise exception 'expected duplicate';
  exception when unique_violation then null;
  end; $;
  select public.push_dispatch_state('${app}');`), "1");
assert.equal(await sql(`begin; select ${reserve(app,randomUUID(),1)}; rollback;`), "t");

// Only clean our own two synthetic scopes after all assertions pass. Failures retain evidence.
assert.equal(await sql(`begin;
  do $$
  declare affected int;
  begin
    delete from public.push_campaigns where id in ('${owner}','${otherId}') and title='${marker}'
      and tenant_domain in ('${tenant}','${alias}') and onesignal_app_id in ${scopes} and status='failed';
    get diagnostics affected = row_count;
    if affected <> 2 then raise exception 'campaign mismatch'; end if;
    delete from public.push_dispatch_locks where onesignal_app_id in ${scopes} and version=1 and open_campaign_id is null;
    get diagnostics affected = row_count;
    if affected <> 2 then raise exception 'lock mismatch'; end if;
  end; $;
  commit; select true;`, false), "t");
console.log("PASS: 1 winner, 19 conflicts, isolated scope, stale version, owner, rollback, cleanup.");
