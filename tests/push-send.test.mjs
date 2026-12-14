import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import test from "node:test";

const app = randomUUID();
const tenant = "brand.invalid";
const device = randomUUID();
const other = randomUUID();
const notification = randomUUID();
const secret = "synthetic-private-marker";
const row = { tenant_domain: tenant, onesignal_app_id: app, permission_status: "granted", onesignal_id: device };
const settings = { publicUrl: "https://" + tenant, oneSignalAppId: app, tenantDomain: tenant };
const payload = { title: "synthetic-title", message: "synthetic-text", targetType: "test", operationId: randomUUID() };

const modules = {
  "server-only": "",
  "next/server": "export const NextResponse = Response",
  "@/lib/app-config": "export const appConfig = globalThis.pushTestConfig",
  "@/lib/app-settings": "export const extractHostname = value => new URL(value).hostname",
  "@/lib/app-settings.server": "export const getAppSettings = async () => globalThis.fixture.settings",
  "@/lib/supabase/server": "export const createSupabaseAdminClient = () => globalThis.fixture.db",
  "@/lib/admin-identity.server": "export const requireTenantAccess = async () => globalThis.fixture.admin",
  "@/lib/logger/server": "export const logServerInfo = (...args) => globalThis.fixture.logs.push(args), logServerWarn = logServerInfo",
  "@/lib/admin-audit.server": [
    "export class AdminAuditUnavailableError extends Error {}",
    "export async function beginAdminAudit() { if (!globalThis.fixture.audit) throw new AdminAuditUnavailableError(); return {} }",
    "export async function completeAdminAudit(_, input) { globalThis.fixture.terminal.push(input); return true }",
  ].join("\n"),
};
globalThis.pushTestConfig = settings;
const loader = registerHooks({
  resolve(name, context, next) {
    if (Object.hasOwn(modules, name)) {
      return { url: "data:text/javascript," + encodeURIComponent(modules[name]), shortCircuit: true };
    }
    if (name.startsWith("@/lib/")) {
      return { url: new URL("../" + name.slice(2) + ".ts", import.meta.url).href, shortCircuit: true };
    }
    return next(name, context);
  },
});
const { POST, maxDuration } = await import("../app/api/push/send/route.ts");
const { estimatePush, selectRecipients } = await import("../lib/push-recipients.server.ts");
loader.deregister();

function setup(t) {
  const saved = [process.env.ONESIGNAL_TEST_SUBSCRIPTION_ID, process.env.ONESIGNAL_REST_API_KEY, process.env.VERCEL_ENV];
  process.env.VERCEL_ENV = "production";
  process.env.ONESIGNAL_TEST_SUBSCRIPTION_ID = device;
  process.env.ONESIGNAL_REST_API_KEY = secret;
  t.after(() => {
    for (const [index, name] of ["ONESIGNAL_TEST_SUBSCRIPTION_ID", "ONESIGNAL_REST_API_KEY", "VERCEL_ENV"].entries()) {
      if (saved[index] === undefined) delete process.env[name];
      else process.env[name] = saved[index];
    }
  });
  const f = globalThis.fixture = {
    admin: {}, audit: true, persistedApp: app, settings: { ...settings }, rows: [row], campaigns: new Map(),
    logs: [], terminal: [], requests: [], reads: 0, pageSize: 10000,
    respond: () => Response.json({ id: notification }),
    db: { from(table) {
      const filters = {};
      let insert, update;
      return {
        select(_, options) {
          if (table === "push_subscriptions") {
            f.reads++;
            assert.equal(options.count, "exact");
          }
          return this;
        },
        eq(field, value) { filters[field] = value; return this; },
        limit(n) {
          const matches = f.rows.filter(r => Object.entries(filters).every(([key, value]) => r[key] === value));
          return { data: matches.slice(0, Math.min(n, f.pageSize)), count: matches.length };
        },
        insert(record) { insert = record; return this; },
        update(record) { update = record; return this; },
        single() {
          if (table === "app_settings") {
            assert.equal(filters.tenant_domain, tenant);
            return { data: { tenant_domain: tenant, onesignal_app_id: f.persistedApp } };
          }
          assert.equal(table, "push_campaigns");
          if (insert) {
            if (f.campaigns.has(insert.id)) return { error: { code: "23505" } };
            f.campaigns.set(insert.id, insert);
            return { data: { id: insert.id } };
          }
          if (f.failUpdate) return { error: { message: secret } };
          const stored = f.campaigns.get(filters.id);
          assert.equal(filters.tenant_domain, stored.tenant_domain);
          assert.equal(filters.onesignal_app_id, stored.onesignal_app_id);
          Object.assign(stored, update);
          return { data: { id: filters.id } };
        },
      };
    } },
  };
  t.mock.method(globalThis, "fetch", async (url, options) => {
    f.requests.push({ url, ...options, body: JSON.parse(options.body) });
    return f.respond(options);
  });
  return f;
}

function send(overrides = {}, origin = settings.publicUrl) {
  const headers = new Headers({ host: tenant, "x-forwarded-host": tenant });
  if (origin !== null) headers.set("Origin", origin);
  return POST({ headers, json: async () => ({ ...payload, ...overrides }) });
}

test("only explicit targets with a confirmation UUID are allowed, never browser recipients", async t => {
  const f = setup(t);
  for (const targetType of [undefined, null, true, 0, "ALL", "", " all ", {}, []]) {
    assert.equal((await send({ targetType })).status, 400);
  }
  for (const extra of [{ subscriptionId: device }, { include_subscription_ids: [device] }, { operationId: "" }]) {
    assert.equal((await send(extra)).status, 400);
  }
  f.admin = null;
  assert.equal((await send()).status, 401);
  assert.equal(f.reads, 0);
  assert.equal(f.requests.length, 0);
});

test("test fails closed without configured, valid and unambiguous authorized subscription", async t => {
  const f = setup(t);
  delete process.env.ONESIGNAL_TEST_SUBSCRIPTION_ID;
  assert.equal((await (await send()).json()).error, "Aparelho de teste não configurado.");
  assert.equal((await estimatePush(f.db, settings)).testConfigured, false);
  process.env.ONESIGNAL_TEST_SUBSCRIPTION_ID = "bad";
  assert.equal((await send()).status, 400);
  process.env.ONESIGNAL_TEST_SUBSCRIPTION_ID = device;
  for (const rows of [[], [row, row], [{ ...row, onesignal_id: other }], [{ ...row, tenant_domain: "other.invalid" }],
    [{ ...row, onesignal_app_id: other }], [{ ...row, onesignal_app_id: null }], [{ ...row, permission_status: "denied" }]]) {
    f.rows = rows;
    assert.equal((await estimatePush(f.db, settings)).test, 0);
    assert.equal((await send()).status, 400);
  }
  assert.equal(f.campaigns.size, 0);
  assert.equal(f.requests.length, 0);
});

test("scope, credential and mandatory audit failures block dispatch", async t => {
  const f = setup(t);
  for (const override of [{ tenantDomain: "other.invalid" }, { oneSignalAppId: other }]) {
    f.settings = { ...settings, ...override };
    assert.equal((await send()).status, 503);
  }
  f.settings = settings;
  for (const missingOrStale of [null, other]) {
    f.persistedApp = missingOrStale;
    assert.equal(await estimatePush(f.db, settings), null);
    assert.equal((await send()).status, 503);
  }
  f.persistedApp = app;
  delete process.env.ONESIGNAL_REST_API_KEY;
  assert.equal((await send()).status, 503);
  assert.equal(f.reads, 0);
  process.env.ONESIGNAL_REST_API_KEY = secret;
  f.audit = false;
  assert.equal((await send()).status, 503);
  assert.equal(f.campaigns.size, 0);
  assert.equal(f.requests.length, 0);
});

test("one confirmation reserves one campaign across concurrent clicks and replays", async t => {
  const f = setup(t);
  f.rows.unshift({ ...row, onesignal_id: other });
  assert.equal((await estimatePush(f.db, settings)).test, 1);
  const results = await Promise.all([send(), send()]);
  assert.deepEqual(results.map(r => r.status).sort(), [200, 409]);
  assert.equal((await send()).status, 409);
  assert.equal(f.requests.length, 1);
  const req = f.requests[0];
  assert.equal(req.method, "POST");
  assert.equal(req.url, "https://api.onesignal.com/notifications");
  assert.equal(req.headers.Authorization, "Key " + secret);
  assert.equal(req.body.app_id, app);
  assert.equal(req.body.target_channel, "push");
  assert.deepEqual(req.body.include_subscription_ids, [device]);
  assert.equal(req.body.idempotency_key, payload.operationId);
  assert.equal(f.campaigns.get(payload.operationId).status, "sent");
  assert.equal(f.campaigns.get(payload.operationId).error_message, null);
  assert.equal(f.logs[0][1].keyFingerprint, createHash("sha256").update(secret).digest("hex").slice(0, 8));
  for (const r of results) assert.ok(!(await r.text()).includes(device));
  const operationId = randomUUID();
  await send({ operationId });
  assert.equal(f.requests[1].body.idempotency_key, operationId);
});

test("general selector retains isolation, truncation detection and deduplication while paused", async t => {
  const f = setup(t);
  f.rows = [row, row, { ...row, onesignal_id: other }, { ...row, onesignal_id: "bad" },
    { ...row, tenant_domain: "other.invalid", onesignal_id: randomUUID() },
    { ...row, onesignal_app_id: other, onesignal_id: randomUUID() },
    { ...row, onesignal_app_id: null, onesignal_id: randomUUID() },
    { ...row, permission_status: "denied", onesignal_id: randomUUID() }];
  const select = () => selectRecipients(f.db, { tenantDomain: tenant, appId: app }, "all");
  assert.equal((await estimatePush(f.db, settings)).all, null);
  assert.equal(f.reads, 1);
  f.pageSize = 2;
  assert.equal((await select()).reason, "selection_incomplete");
  f.pageSize = 10000;
  assert.deepEqual((await select()).ids, [device, other]);
  f.rows = Array(10001).fill(row);
  assert.equal((await select()).reason, "selection_incomplete");
  f.rows = [];
  assert.equal((await select()).reason, "no_recipients");
  assert.equal(f.requests.length, 0);
});

test("only valid notification IDs can mean acceptance, partial acceptance is explicit", async t => {
  const f = setup(t);
  for (const [body, expected, reason] of [
    [{ id: "" }, "failed", "no_recipients"], [{}, "created", "invalid_notification_id"],
    [{ id: "bad" }, "created", "invalid_notification_id"], [null, "created", "invalid_response"],
    ["invalid JSON", "created", "invalid_json"], [{ id: notification, errors: { invalid_player_ids: [device] } }, "sent", "accepted_with_issues"],
  ]) {
    f.respond = () => typeof body === "string" ? new Response(body) : Response.json(body);
    const operationId = randomUUID();
    const response = await send({ operationId });
    assert.equal(response.ok, expected === "sent");
    if (response.ok) assert.equal((await response.json()).outcome, "partial");
    assert.equal(f.campaigns.get(operationId).status, expected);
    assert.equal(f.logs.at(-1)[1].reason, reason);
  }
});

test("B-4 fixed categories never retain raw or nested provider content, headers or IDs", async t => {
  const f = setup(t);
  for (const [status, category, message] of [
    [400, "request_rejected", "x".repeat(100000)], [401, "credential", "invalid API key"],
    [403, "permission", "permission"], [403, "ip_restriction", "IP allowlist"],
    [403, "authorization", "forbidden"], [429, "rate_limit", "slow down"], [503, "provider_unavailable", "outage"],
  ]) {
    f.respond = () => Response.json({ message, headers: { authorization: secret }, request_id: device,
      errors: [{ message: secret }], nested: { raw: secret } }, { status });
    const operationId = randomUUID();
    const response = await send({ operationId });
    assert.equal(response.status, 502);
    const campaign = f.campaigns.get(operationId);
    assert.equal(campaign.status, status === 503 ? "created" : "failed");
    assert.equal(f.logs.at(-1)[1].providerErrorCategory, category);
    assert.equal(f.logs.at(-1)[1].httpStatus, status);
    assert.ok(campaign.error_message.length <= 500);
    const output = JSON.stringify([f.logs, f.terminal, campaign.error_message, await response.json()]);
    for (const marker of [secret, device, payload.message, payload.title, "authorization:"]) assert.ok(!output.includes(marker));
  }
});

test("timeout and transport failures remain unresolved without automatic retry", async t => {
  const f = setup(t);
  const timer = t.mock.method(AbortSignal, "timeout", () => AbortSignal.abort());
  f.respond = ({ signal }) => { throw signal.reason; };
  assert.equal((await send()).status, 502);
  assert.equal(timer.mock.calls[0].arguments[0], 30000);
  assert.equal(f.logs.at(-1)[1].reason, "timeout");
  timer.mock.restore();
  f.respond = () => { throw new Error(secret); };
  const operationId = randomUUID();
  assert.equal((await send({ operationId })).status, 502);
  assert.equal(f.logs.at(-1)[1].reason, "transport_error");
  assert.equal((await send({ operationId })).status, 409);
  assert.equal(f.requests.length, 2);
  assert.ok([...f.campaigns.values()].every(c => c.status === "created" && !c.sent_at));
  assert.ok(f.terminal.some(event => event.outcome === "partial"));
  assert.ok(!JSON.stringify(f.logs).includes(secret));
});

test("post-acceptance persistence failure never causes a second dispatch", async t => {
  const f = setup(t);
  f.failUpdate = true;
  const response = await send();
  assert.equal(response.status, 502);
  assert.equal((await response.json()).outcome, "accepted");
  assert.equal(f.terminal[0].action, "push.partial");
  assert.equal(f.terminal[0].metadataJson.notificationAccepted, true);
  assert.equal((await send()).status, 409);
  assert.equal(f.requests.length, 1);
});

test("confirmation requires a real destination choice and a synchronous double-click guard", () => {
  const source = readFileSync("components/admin-push-form.tsx", "utf8");
  assert.doesNotMatch(source, /type="submit"|ONESIGNAL_TEST_SUBSCRIPTION_ID|include_subscription_ids/);
  assert.match(source, /onSubmit=\{event => event.preventDefault\(\)\}/);
  assert.match(source, /operationId: crypto.randomUUID\(\)/);
  assert.match(source, /sending\.current = true;[\s\S]*void sendPush/);
  assert.match(source, /onClick=\{acceptSend\}/);
});


test("exact HTTPS origin required independently of Host, preview and MFA guard", async t => {
  const f = setup(t);
  for (const origin of [null, "null", "", "http://" + tenant, "https://other.invalid", settings.publicUrl + ":8443",
    settings.publicUrl + "/", settings.publicUrl + ".evil.invalid", "https://user@" + tenant, "bad"]) {
    assert.equal((await send({}, origin)).status, 403);
  }
  delete process.env.VERCEL_ENV;
  assert.equal((await send()).status, 403);
  process.env.VERCEL_ENV = "preview";
  assert.equal((await send()).status, 403);
  process.env.VERCEL_ENV = "production";
  f.admin = null;
  assert.equal((await send()).status, 401);
  assert.equal((await send({ targetType: "all" })).status, 401);
  assert.equal(f.reads, 0);
  assert.equal(f.requests.length, 0);
  f.admin = {};
  assert.equal((await send()).status, 200);
});

test("different simultaneous collective confirmations both fail closed before selection or reservation", async t => {
  const f = setup(t);
  const results = await Promise.all([randomUUID(), randomUUID()].map(operationId => send({ targetType: "all", operationId })));
  for (const result of results) {
    assert.equal(result.status, 409);
    assert.match((await result.json()).error, /reconciliação/);
  }
  assert.equal(f.reads, 0);
  assert.equal(f.campaigns.size, 0);
  assert.equal(f.requests.length, 0);
  assert.match(readFileSync("components/admin-push-form.tsx", "utf8"), /disabled\s+onKeyDown|disabled\s+type="button"/);
});

for (const reason of ["processing", "timeout", "http_503", "transport_error", "persistence_failed"]) {
  test("no new collective confirmation after " + reason + ", authorized test stays isolated", async t => {
    const f = setup(t);
    for (const [domain, appId] of [[tenant, app], ["other.invalid", app], [tenant, other]]) {
      f.campaigns.set(randomUUID(), { target_type: "all", status: "created", tenant_domain: domain,
        onesignal_app_id: appId, created_at: "2000-01-01", error_message: reason === "processing" ? null : reason });
    }
    assert.equal((await send({ targetType: "all", operationId: randomUUID() })).status, 409);
    assert.equal(f.requests.length, 0);
    assert.equal((await send()).status, 200);
    assert.equal(f.requests.length, 1);
    assert.deepEqual(f.requests[0].body.include_subscription_ids, [device]);
    assert.equal([...f.campaigns.values()].filter(c => c.status === "created").length, 3);
  });
}

test("slow preparation leaves budget for persistence and audit without dispatch", async t => {
  const f = setup(t);
  assert.equal(maxDuration, 60);
  let clock = 0;
  t.mock.method(performance, "now", () => (clock += 16000));
  assert.equal((await send()).status, 503);
  assert.equal(f.requests.length, 0);
  assert.equal(f.campaigns.get(payload.operationId).status, "failed");
  assert.equal(f.terminal[0].outcome, "failure");
  assert.equal(f.logs.at(-1)[1].reason, "dispatch_deadline");
});
