import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { registerHooks } from "node:module";
import test from "node:test";
import { setTimeout as delay } from "node:timers/promises";

const loader = registerHooks({
  resolve(specifier, context, next) {
    if (specifier === "server-only") return { url: "data:text/javascript,export%20{}", shortCircuit: true };
    if (specifier === "@/lib/request-security" || specifier === "@/lib/logger/server") {
      return { url: new URL(`../${specifier.slice(2)}.ts`, import.meta.url).href, shortCircuit: true };
    }
    return next(specifier, context);
  },
});
const { getOneSignalStock, getOneSignalCampaignReports } = await import("../lib/admin-onesignal.server.ts");
loader.deregister();

const appA = "10000000-0000-4000-8000-000000000001";
const appB = "10000000-0000-4000-8000-000000000002";
const messageId = "20000000-0000-4000-8000-000000000001";
const config = (tenant, appId) => ({
  tenant, publicUrl: `https://${tenant}`, settingsAppId: appId, deploymentAppId: appId,
});
const a = config("premium-a.invalid", appA);
const b = config("premium-b.invalid", appB);
const app = (scope, active) => ({
  id: scope.settingsAppId,
  chrome_web_origin: scope.publicUrl,
  channels: { push: { enabled: true, platforms: ["web"] } },
  messageable_players: active,
});
const now = new Date().toISOString();
const campaign = {
  id: "local-1", status: "sent", created_at: now, onesignal_app_id: appA, onesignal_notification_id: messageId,
};

function mockProvider(t, responder, enabled = "true") {
  const original = { key: process.env.ONESIGNAL_REST_API_KEY, enabled: process.env.ONESIGNAL_ADMIN_METRICS_ENABLED };
  process.env.ONESIGNAL_REST_API_KEY = `synthetic-${t.name}`;
  process.env.ONESIGNAL_ADMIN_METRICS_ENABLED = enabled;
  t.after(() => {
    for (const [env, value] of [
      ["ONESIGNAL_REST_API_KEY", original.key], ["ONESIGNAL_ADMIN_METRICS_ENABLED", original.enabled],
    ]) {
      if (value === undefined) delete process.env[env];
      else process.env[env] = value;
    }
  });
  return t.mock.method(globalThis, "fetch", responder);
}

test("active stock is opt-in and refuses inconsistent deployment, tenant or malformed IDs", async t => {
  const info = t.mock.method(console, "log", () => {});
  const transport = mockProvider(t, () => { throw Error("unexpected"); }, "false");
  assert.equal(await getOneSignalStock(a), null);
  const metadata = info.mock.calls[0].arguments[2];
  const key = process.env.ONESIGNAL_REST_API_KEY;
  assert.match(metadata.keyFingerprint, /^[0-9a-f]{8}$/);
  assert.equal(metadata.keyFingerprint, createHash("sha256").update(key).digest("hex").slice(0, 8));
  assert.ok(!JSON.stringify(metadata).includes(key));
  process.env.ONESIGNAL_ADMIN_METRICS_ENABLED = "true";
  assert.equal(await getOneSignalStock({ ...a, deploymentAppId: appB }), null);
  assert.equal(await getOneSignalStock({ ...a, tenant: b.tenant }), null);
  assert.equal(await getOneSignalStock(config(a.tenant, "bad/id")), null);
  assert.equal(transport.mock.callCount(), 0);
});

test("active stock preserves a real zero, isolates tenants and coalesces concurrent reads", async t => {
  const transport = mockProvider(t, async (url, options) => {
    assert.equal(url.origin, "https://api.onesignal.com");
    assert.equal(options.method, "GET");
    assert.equal(options.redirect, "error");
    assert.equal(options.cache, "no-store");
    assert.match(options.headers.Authorization, /^Key synthetic-/);
    const scope = url.pathname.endsWith(appA) ? a : b;
    return Response.json(app(scope, scope === a ? 42 : 0));
  });
  const [first, same, other] = await Promise.all([getOneSignalStock(a), getOneSignalStock(a), getOneSignalStock(b)]);
  assert.equal(first.active, 42);
  assert.deepEqual(same, first);
  assert.equal(other.active, 0);
  assert.equal(transport.mock.callCount(), 2);
  assert.equal(await getOneSignalStock(config(b.tenant, appA)), null);
  assert.equal(transport.mock.callCount(), 3);
});

test("a mixed app, unknown platforms, mismatched ID or Safari origin cannot supply Web stock", async t => {
  const variants = [
    { ...app(a, 1), channels: { push: { enabled: true, platforms: ["web", "android"] } } },
    { ...app(a, 1), channels: {} },
    { ...app(a, 1), id: appB },
    { ...app(a, 1), safari_site_origin: b.publicUrl },
    { ...app(a, 1), messageable_players: "12" },
  ];
  const transport = mockProvider(t, async () => Response.json(variants.shift()));
  for (let index = 0; index < 5; index++) {
    process.env.ONESIGNAL_REST_API_KEY = `synthetic-variant-${index}`;
    assert.equal(await getOneSignalStock(a), null);
  }
  assert.equal(transport.mock.callCount(), 5);
});

test("rate limits, invalid bodies and network timeout remain unavailable", async t => {
  const warnings = t.mock.method(console, "warn", () => {});
  const timeout = t.mock.method(AbortSignal, "timeout");
  const transport = mockProvider(t, async (_url, { signal }) => {
    if (process.env.ONESIGNAL_REST_API_KEY === "synthetic-rate") return new Response(null, { status: 429 });
    if (process.env.ONESIGNAL_REST_API_KEY === "synthetic-json") return new Response("{");
    await delay(10_000, undefined, { signal });
    throw Error("unexpected");
  });
  for (const key of ["synthetic-rate", "synthetic-json", "synthetic-timeout"]) {
    process.env.ONESIGNAL_REST_API_KEY = key;
    assert.equal(await getOneSignalStock(a), null);
    assert.equal(await getOneSignalStock(a), null);
  }
  assert.equal(transport.mock.callCount(), 3);
  const diagnostics = warnings.mock.calls.map(({ arguments: [prefix, event, metadata] }) => {
    assert.equal(prefix, "[server-log]");
    assert.equal(event, "admin_onesignal_metrics_read");
    assert.deepEqual(Object.keys(metadata).sort(), [
      "appIdMatches", "credentialPresent", "durationMs", "endpoint", "flagEnabled",
      "httpStatus", "keyFingerprint", "originValid", "reason", "tenantMatches", "timedOut",
      ...(metadata.reason === "http_error" ? ["providerErrorCategory"] : []),
    ].sort());
    assert.ok(metadata.durationMs >= 0);
    return [metadata.reason, metadata.httpStatus, metadata.timedOut];
  });
  assert.deepEqual(diagnostics, [
    ["http_error", 429, false],
    ["response_json_error", 200, false],
    ["timeout", undefined, true],
  ]);
  assert.deepEqual(timeout.mock.calls.map(call => call.arguments), [[3000], [3000], [3000]]);
});

test("HTTP errors log a bounded category and a short fingerprint without secrets or response text", async t => {
  const warnings = t.mock.method(console, "warn", () => {});
  const bodies = [
    ["Authorization requires a valid API key", "invalid_key"],
    ["Permission to view this app was denied", "app_permission"],
    ["Forbidden. The Authorization key does not have permission to view this app.", "app_permission"],
    ["x".repeat(2048) + " Authorization requires a valid API key", "other"],
  ];
  const marker = "synthetic-sensitive-response";
  let body = "";
  mockProvider(t, async () => new Response(marker + body, { status: 403 }));
  for (const [index, [message, category]] of bodies.entries()) {
    body = message;
    const key = `synthetic-private-key-${index}`;
    process.env.ONESIGNAL_REST_API_KEY = key;
    assert.equal(await getOneSignalStock(a), null);
    const call = warnings.mock.calls[index].arguments;
    const metadata = call[2];
    assert.equal(metadata.reason, "http_error");
    assert.equal(metadata.httpStatus, 403);
    assert.equal(metadata.providerErrorCategory, category);
    assert.equal(metadata.keyFingerprint, createHash("sha256").update(key).digest("hex").slice(0, 8));
    assert.ok(!JSON.stringify(call).includes(key));
    assert.ok(!JSON.stringify(call).includes(marker));
  }
});

test("campaigns enforce app scope and API retention and use delivered as CTR denominator", async t => {
  const transport = mockProvider(t, async url => {
    if (url.pathname.startsWith("/apps/")) return Response.json(app(a, 42));
    assert.equal(url.pathname, `/notifications/${messageId}`);
    assert.equal(url.searchParams.get("app_id"), appA);
    return Response.json({ id: messageId, app_id: appA, successful: 40, converted: 10, received: 2 });
  });
  const reports = await getOneSignalCampaignReports(a, [
    campaign,
    { ...campaign, id: "other-app", onesignal_app_id: appB },
    { ...campaign, id: "old", created_at: "2020-01-01T00:00:00Z" },
    { ...campaign, id: "legacy", onesignal_app_id: null },
    { ...campaign, id: "failed", status: "failed" },
  ]);
  const result = reports.get(campaign.id);
  assert.deepEqual([...reports.keys()], [campaign.id]);
  assert.deepEqual({ delivered: result.delivered, clicks: result.clicks, ctr: result.ctr }, {
    delivered: 40, clicks: 10, ctr: 0.25,
  });
  assert.equal(transport.mock.callCount(), 2);
});

test("campaigns reject provider identity mismatch and avoid CTR on zero deliveries", async t => {
  mockProvider(t, async url => url.pathname.startsWith("/apps/")
    ? Response.json(app(a, 42))
    : Response.json({
      id: messageId,
      app_id: process.env.ONESIGNAL_REST_API_KEY === "synthetic-other-app" ? appB : appA,
      successful: 0, converted: 0,
    }));
  process.env.ONESIGNAL_REST_API_KEY = "synthetic-other-app";
  assert.equal((await getOneSignalCampaignReports(a, [campaign])).get(campaign.id), null);
  process.env.ONESIGNAL_REST_API_KEY = "synthetic-zero";
  const zero = (await getOneSignalCampaignReports(a, [campaign])).get(campaign.id);
  assert.equal(zero.delivered, 0);
  assert.equal(zero.clicks, 0);
  assert.equal(zero.ctr, null);
});
