import assert from "node:assert/strict";
import { generateKeyPairSync, verify } from "node:crypto";
import { registerHooks } from "node:module";
import test from "node:test";
import { setTimeout as delay } from "node:timers/promises";

const hook = registerHooks({
  resolve(specifier, context, next) {
    if (specifier === "server-only") return { url: "data:text/javascript,export%20{}", shortCircuit: true };
    if (specifier === "@/lib/logger/server") {
      return { url: new URL("../lib/logger/server.ts", import.meta.url).href, shortCircuit: true };
    }
    return next(specifier, context);
  },
});
const { getGa4Landing, getGa4Period } = await import("../lib/admin-ga4.server.ts");
hook.deregister();

const tenantA = { tenant: "pwa.a.invalid", publicUrl: "https://pwa.a.invalid" };
const tenantB = { tenant: "pwa.b.invalid", publicUrl: "https://pwa.b.invalid" };
const keys = generateKeyPairSync("rsa", { modulusLength: 2048, privateKeyEncoding: { type: "pkcs8", format: "pem" } });
const scope = "https://www.googleapis.com/auth/analytics.readonly";
const tokenUrl = "https://oauth2.googleapis.com/token";
const fixedTime = Date.parse("2026-12-08T01:10:00Z");

function configure(t, options = {}) {
  const env = {
    GA4_ADMIN_TENANT_DOMAIN: tenantA.tenant,
    GA4_ADMIN_PROPERTY_ID: "111111111",
    GA4_ADMIN_STREAM_ID: "222222222",
    GA4_ADMIN_LANDING_HOST: "landing-a.invalid",
    GA4_ADMIN_TIME_ZONE: "America/Sao_Paulo",
    GA4_ADMIN_ATTRIBUTION: '{"sources":["newsletter"],"media":["email"],"campaigns":["instalacao"]}',
    GA4_ADMIN_INSTALL_KEY_EVENT_SINCE: undefined,
    GA4_ADMIN_SERVICE_ACCOUNT_JSON: JSON.stringify({
      type: "service_account",
      client_email: `${t.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 45)}@synthetic.iam.gserviceaccount.com`,
      private_key: keys.privateKey,
    }),
    ...options,
  };
  const old = Object.fromEntries(Object.keys(env).map(name => [name, process.env[name]]));
  for (const [name, value] of Object.entries(env)) {
    if (value === undefined) delete process.env[name];
    else process.env[name] = value;
  }
  t.after(() => {
    for (const [name, value] of Object.entries(old)) {
      if (value === undefined) delete process.env[name];
      else process.env[name] = value;
    }
  });
  t.mock.method(Date, "now", () => fixedTime);
}

function mockReport(request, rows, metadata = { timeZone: "America/Sao_Paulo" }) {
  return {
    dimensionHeaders: request.dimensions, metricHeaders: request.metrics, metadata, rowCount: rows.length,
    rows: rows.map(([labels, values]) => ({
      dimensionValues: labels.map(value => ({ value })), metricValues: values.map(value => ({ value: String(value) })),
    })),
  };
}

function fixture(requests, sessions = 100) {
  const end = requests[0].dateRanges[0].endDate.replaceAll("-", "");
  const rows = [
    [[[], [sessions, 78]]],
    [[[end, "install_click"], [15]], [[end, "page_view"], [120]]],
    [[["newsletter", "email"], [30]]],
    [[["mobile"], [60]]],
    [[["instalacao"], [30]]],
  ];
  return requests.map((request, index) => mockReport(request, rows[index]));
}

function transport(t, handler) {
  const calls = [];
  t.mock.method(globalThis, "fetch", async (url, options) => {
    calls.push({ url, options });
    assert.equal(options.method, "POST");
    assert.equal(options.redirect, "error");
    assert.equal(options.cache, "no-store");
    if (url === tokenUrl) {
      const assertion = new URLSearchParams(options.body).get("assertion");
      const [header, claims, signature] = assertion.split(".");
      const payload = JSON.parse(Buffer.from(claims, "base64url"));
      assert.equal(payload.scope, scope);
      assert.equal(payload.aud, tokenUrl);
      assert.equal(payload.exp - payload.iat, 300);
      assert(verify("RSA-SHA256", Buffer.from(`${header}.${claims}`), keys.publicKey, Buffer.from(signature, "base64url")));
      return Response.json({ token_type: "Bearer", access_token: "synthetic-access-token" });
    }
    assert.equal(options.headers.Authorization, "Bearer synthetic-access-token");
    assert.match(url, /^https:\/\/analyticsdata\.googleapis\.com\/v1beta\/properties\/\d+:(batchRunReports|runReport)$/);
    return handler(url, JSON.parse(options.body), options.signal);
  });
  return calls;
}

test("GA4 fails closed for missing credentials, wrong tenant and arbitrary property values", async t => {
  configure(t, { GA4_ADMIN_SERVICE_ACCOUNT_JSON: undefined });
  const fetch = t.mock.method(globalThis, "fetch", () => { throw Error("unexpected"); });
  assert.equal(await getGa4Landing(tenantA, "7d"), null);
  process.env.GA4_ADMIN_SERVICE_ACCOUNT_JSON = JSON.stringify({
    type: "service_account", client_email: "test@synthetic.iam.gserviceaccount.com", private_key: keys.privateKey,
  });
  assert.equal(await getGa4Landing(tenantB, "7d"), null);
  assert.equal(await getGa4Landing({ ...tenantB, tenant: tenantA.tenant }, "7d"), null);
  process.env.GA4_ADMIN_PROPERTY_ID = "111111111:runReport?property=999";
  assert.equal(await getGa4Landing(tenantA, "7d"), null);
  assert.equal(fetch.mock.callCount(), 0);
});

test("GA4 date windows use property time zone and reject arbitrary periods and property input", async t => {
  configure(t);
  const ranges = [];
  transport(t, (url, { requests }) => {
    assert.match(url, /111111111:batchRunReports$/);
    ranges.push(requests[0].dateRanges[0]);
    for (const request of requests) {
      assert.deepEqual(request.dimensionFilter.andGroup.expressions.slice(0, 3).map(rule => [
        rule.filter.fieldName, rule.filter.inListFilter.values[0],
      ]), [["hostName", "landing-a.invalid"], ["streamId", "222222222"], ["pagePath", "/"]]);
    }
    return Response.json({ reports: fixture(requests) });
  });
  const malicious = getGa4Period(["30d", "123"]);
  assert.equal(malicious, "7d");
  for (const period of ["today", malicious, "30d"]) {
    const report = await getGa4Landing({ ...tenantA, property: "9999999" }, period);
    assert.equal(report.events.clicks, 15);
    assert.equal(report.events.views, 120);
    assert.deepEqual(report.totals, { sessions: 100, activeUsers: 78 });
    assert.equal(report.installIntentRate, null);
    assert.deepEqual(report.campaigns, [{ labels: ["instalacao"], sessions: 30 }]);
  }
  assert.deepEqual(ranges, [
    { startDate: "2026-12-07", endDate: "2026-12-07" },
    { startDate: "2026-12-01", endDate: "2026-12-07" },
    { startDate: "2026-11-08", endDate: "2026-12-07" },
  ]);
});

test("the in-flight cache coalesces reads and isolates tenant, property, stream and period", async t => {
  configure(t);
  const calls = transport(t, async (url, { requests }) => {
    await delay(10);
    return Response.json({ reports: fixture(requests, url.includes("111111111") ? 100 : 200) });
  });
  const [a, same] = await Promise.all([getGa4Landing(tenantA, "7d"), getGa4Landing(tenantA, "7d")]);
  assert.equal(a, same);
  assert.equal(calls.length, 2);
  process.env.GA4_ADMIN_TENANT_DOMAIN = tenantB.tenant;
  process.env.GA4_ADMIN_PROPERTY_ID = "333333333";
  process.env.GA4_ADMIN_STREAM_ID = "444444444";
  process.env.GA4_ADMIN_LANDING_HOST = "landing-b.invalid";
  assert.equal(await getGa4Landing(tenantA, "7d"), null);
  assert.equal((await getGa4Landing(tenantB, "7d")).totals.sessions, 200);
  assert.equal(calls.length, 4);
  process.env.GA4_ADMIN_PROPERTY_ID = "111111111";
  assert.equal((await getGa4Landing(tenantB, "7d")).totals.sessions, 100);
  assert.equal(calls.length, 6);
});

test("invalid, thresholded or unapproved rows remain unavailable without hiding valid sections", async t => {
  configure(t);
  transport(t, (_url, { requests }) => {
    const reports = fixture(requests);
    reports[0].rows[0].metricValues.pop();
    reports[1].metadata.subjectToThresholding = true;
    reports[2].rows[0].dimensionValues[0].value = "private@invalid";
    reports[4].metadata.timeZone = "UTC";
    return Response.json({ reports });
  });
  const report = await getGa4Landing(tenantA, "7d");
  assert.equal(report.totals, null);
  assert.equal(report.events, null);
  assert.equal(report.sources, null);
  assert.equal(report.campaigns, null);
  assert.deepEqual(report.devices, [{ labels: ["mobile"], sessions: 60 }]);
  assert.doesNotMatch(JSON.stringify(report), /private@invalid/);
});

test("wrong property authorization is unavailable and briefly cached", async t => {
  configure(t);
  const calls = transport(t, () => new Response(null, { status: 403 }));
  assert.equal(await getGa4Landing(tenantA, "7d"), null);
  assert.equal(await getGa4Landing(tenantA, "7d"), null);
  assert.equal(calls.length, 2);
});

test("explicit zero stays zero and a truncated daily report cannot yield a period total", async t => {
  configure(t);
  transport(t, (_url, { requests }) => {
    const reports = fixture(requests, 0);
    reports[0].rows[0].metricValues[1].value = "0";
    if (requests[0].dateRanges[0].startDate === requests[0].dateRanges[0].endDate) {
      reports[1] = mockReport(requests[1], []);
    } else {
      reports[1].rowCount = 61;
    }
    return Response.json({ reports });
  });
  const today = await getGa4Landing(tenantA, "today");
  assert.deepEqual(today.totals, { sessions: 0, activeUsers: 0 });
  assert.deepEqual(today.events, { views: 0, clicks: 0, daily: [] });
  assert.equal(today.installIntentRate, null);
  assert.equal((await getGa4Landing(tenantA, "30d")).events, null);
});

test("timeout leaves the dashboard with an unavailable result", async t => {
  configure(t);
  const logs = captureLogs(t);
  let aborted = false;
  transport(t, async (_url, _body, signal) => {
    signal.addEventListener("abort", () => { aborted = true; }, { once: true });
    await delay(10_000, null, { signal });
    throw Error("Expected deadline");
  });
  assert.equal(await getGa4Landing(tenantA, "7d"), null);
  assert.equal(aborted, true);
  assertReads(logs, [["token", 200, "available"], ["batchRunReports", null, "timeout"]]);
});

test("the official install intent rate requires matching sessions and complete key event coverage", async t => {
  configure(t, { GA4_ADMIN_INSTALL_KEY_EVENT_SINCE: "2026-12-01" });
  const logs = captureLogs(t);
  const calls = transport(t, (url, body) => {
    if (url.endsWith(":batchRunReports")) return Response.json({ reports: fixture(body.requests) });
    assert.deepEqual(body.metrics, [{ name: "sessions" }, { name: "sessionKeyEventRate:install_click" }]);
    return Response.json(mockReport(body, [[[], [body.dateRanges[0].startDate === "2026-12-01" ? 100 : 99, 0.08]]]));
  });
  assert.equal((await getGa4Landing(tenantA, "7d")).installIntentRate, 0.08);
  assert.equal((await getGa4Landing(tenantA, "today")).installIntentRate, null);
  assert.equal((await getGa4Landing(tenantA, "30d")).installIntentRate, null);
  assert.equal(calls.filter(({ url }) => url.endsWith(":runReport")).length, 2);
  assertReads(logs, [
    ["token", 200, "available"], ["batchRunReports", 200, "available"], ["runReport", 200, "available"],
    ["token", 200, "available"], ["batchRunReports", 200, "available"], ["runReport", 200, "response_contract_mismatch"],
    ["token", 200, "available"], ["batchRunReports", 200, "available"],
  ]);
});

const privateMarker = "private-body-user@example.invalid";
const validChecks = {
  configPresent: true, tenantMatches: true, hostValid: true,
  propertyValid: true, streamValid: true, credentialValid: true,
};

function captureLogs(t) {
  const logs = [];
  for (const method of ["log", "warn", "error"]) {
    t.mock.method(console, method, (...args) => logs.push(args));
  }
  return logs;
}

function assertNoSecrets(logs) {
  const serialized = JSON.stringify(logs);
  for (const secret of [
    "PRIVATE KEY", "private_key", "client_email", "gserviceaccount.com", "synthetic-access-token",
    "111111111", "222222222", "https://", tenantA.tenant, "landing-a.invalid", privateMarker,
  ]) {
    assert.equal(serialized.includes(secret), false, "unexpected sensitive content in GA4 log");
  }
}

function assertReads(logs, expected) {
  assert.equal(logs.length, expected.length);
  for (const [index, [endpoint, httpStatus, reason]] of expected.entries()) {
    const [prefix, event, metadata] = logs[index];
    assert.equal(prefix, "[server-log]");
    assert.equal(event, "admin_ga4_report_read");
    assert(Number.isInteger(metadata.durationMs) && metadata.durationMs >= 0);
    assert.deepEqual(metadata, { endpoint, httpStatus, reason, durationMs: metadata.durationMs, timedOut: reason === "timeout" });
  }
  assertNoSecrets(logs);
}

test("scope refusals log only the six checks and a fixed reason", async t => {
  const cases = [
    ["config_missing", { GA4_ADMIN_SERVICE_ACCOUNT_JSON: undefined }, { configPresent: false, credentialValid: false }],
    ["tenant_mismatch", { GA4_ADMIN_TENANT_DOMAIN: tenantB.tenant }, { tenantMatches: false }],
    ["host_invalid", { GA4_ADMIN_LANDING_HOST: "https://landing.invalid" }, { hostValid: false }],
    ["property_invalid", { GA4_ADMIN_PROPERTY_ID: "111111111:runReport" }, { propertyValid: false }],
    ["stream_invalid", { GA4_ADMIN_STREAM_ID: "222222222:runReport" }, { streamValid: false }],
    ["credential_invalid", { GA4_ADMIN_SERVICE_ACCOUNT_JSON: privateMarker }, { credentialValid: false }],
    ["attribution_invalid", { GA4_ADMIN_ATTRIBUTION: JSON.stringify({ sources: [privateMarker] }) }, {}],
    ["time_zone_invalid", { GA4_ADMIN_TIME_ZONE: privateMarker }, {}],
    ["credential_signing_error", { GA4_ADMIN_SERVICE_ACCOUNT_JSON: JSON.stringify({
      type: "service_account", client_email: "test@synthetic.iam.gserviceaccount.com",
      private_key: "-----BEGIN PRIVATE KEY-----" + privateMarker,
    }) }, { credentialValid: false }],
  ];
  for (const [reason, options, checks] of cases) {
    await t.test(reason, async sub => {
      configure(sub, options);
      const logs = captureLogs(sub);
      const fetch = sub.mock.method(globalThis, "fetch", () => { throw Error("unexpected"); });
      assert.equal(await getGa4Landing(tenantA, "7d"), null);
      assert.equal(fetch.mock.callCount(), 0);
      assert.deepEqual(logs, [["[server-log]", "admin_ga4_report_scope", { ...validChecks, ...checks, reason }]]);
      assertNoSecrets(logs);
    });
  }
});

test("token failures log one event and skip report requests", async t => {
  const cases = [
    ["token_http_error", 403, () => new Response(privateMarker, { status: 403 })],
    ["transport_error", null, () => { throw Error(privateMarker); }],
    ["response_json_error", 200, () => new Response(privateMarker)],
    ["response_contract_mismatch", 200, () => Response.json({ token_type: "Bearer", access_token: privateMarker })],
  ];
  for (const [reason, status, reply] of cases) {
    await t.test(reason, async sub => {
      configure(sub);
      const logs = captureLogs(sub);
      const fetch = sub.mock.method(globalThis, "fetch", reply);
      assert.equal(await getGa4Landing(tenantA, "7d"), null);
      assert.equal(fetch.mock.callCount(), 1);
      assertReads(logs, [["token", status, reason]]);
    });
  }
});

test("partial batch and optional rate failure log one event per Google request", async t => {
  configure(t, { GA4_ADMIN_INSTALL_KEY_EVENT_SINCE: "2026-12-01" });
  const logs = captureLogs(t);
  const calls = transport(t, (url, body) => {
    if (url.endsWith(":runReport")) return new Response(privateMarker, { status: 403 });
    const reports = fixture(body.requests);
    reports[1].metadata.samplingMetadatas = [{ marker: privateMarker }];
    return Response.json({ reports });
  });
  const report = await getGa4Landing(tenantA, "7d");
  assert.deepEqual(report.totals, { sessions: 100, activeUsers: 78 });
  assert.equal(report.events, null);
  assert.equal(report.installIntentRate, null);
  assert.equal(await getGa4Landing(tenantA, "7d"), report);
  assert.equal(calls.length, 3);
  assertReads(logs, [
    ["token", 200, "available"], ["batchRunReports", 200, "sampling_or_empty"], ["runReport", 403, "report_http_error"],
  ]);
});
