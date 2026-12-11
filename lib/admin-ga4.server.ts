import "server-only";

import { createHash, sign } from "node:crypto";
import { logServerInfo, logServerWarn } from "@/lib/logger/server";

const tokenUrl = "https://oauth2.googleapis.com/token";
const reportsUrl = "https://analyticsdata.googleapis.com/v1beta/properties/";
const readonlyScope = "https://www.googleapis.com/auth/analytics.readonly";
const dayMs = 86_400_000;
const limits = { success: 300_000, failure: 30_000, timeout: 3500 };
const periods = { today: 1, "7d": 7, "30d": 30 } as const;
const events = ["page_view", "install_click"] as const;
const devices = ["desktop", "mobile", "tablet", "(not set)"];

export type Ga4Period = keyof typeof periods;
export type Ga4Context = { tenant: string | undefined; publicUrl: string };
type Range = { startDate: string; endDate: string };
type Filter = { filter: { fieldName: string; inListFilter: { values: string[]; caseSensitive: boolean } } };
type Report = { dimensions: string[]; metrics: string[]; filters: Filter[]; limit: number; top?: boolean };
type Row = { labels: string[]; values: number[] };
type Breakdown = { labels: string[]; sessions: number };
type Daily = { date: string; views: number; clicks: number };
export type Ga4Result = {
  range: Range;
  timeZone: string;
  updatedAt: number;
  totals: { sessions: number; activeUsers: number } | null;
  events: { views: number; clicks: number; daily: Daily[] } | null;
  sources: Breakdown[] | null;
  campaigns: Breakdown[] | null;
  devices: Breakdown[] | null;
  installIntentRate: number | null;
};
const cache = new Map<string, { expires: number; report: Promise<Ga4Result | null> }>();

export function getGa4Period(value: unknown): Ga4Period {
  return value === "today" || value === "30d" ? value : "7d";
}

function record(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
}

function dateValue(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const time = Date.parse(value + "T00:00:00Z");
  return Number.isFinite(time) && new Date(time).toISOString().startsWith(value) ? time : null;
}

function rangeFor(period: Ga4Period, timeZone: string, now: number): Range {
  const endDate = new Intl.DateTimeFormat("sv-SE", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
  const startDate = new Date(Date.parse(endDate + "T00:00:00Z") - (periods[period] - 1) * dayMs).toISOString().slice(0, 10);
  return { startDate, endDate };
}

function attributionList(value: unknown) {
  if (value === undefined) return [];
  if (!Array.isArray(value) || value.length > 50 || value.some(item =>
    typeof item !== "string" || !/^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/.test(item))) {
    throw new Error("Invalid attribution configuration");
  }
  return value as string[];
}

type ScopeReason = "config_missing" | "tenant_mismatch" | "host_invalid" | "property_invalid" |
  "stream_invalid" | "credential_invalid" | "attribution_invalid" | "time_zone_invalid" | "credential_signing_error";

const validScopeChecks = {
  configPresent: true, tenantMatches: true, hostValid: true,
  propertyValid: true, streamValid: true, credentialValid: true,
} satisfies Record<string, boolean>;

function rejectScope(reason: ScopeReason, checks: Partial<Record<keyof typeof validScopeChecks, boolean>> = {}) {
  logServerInfo("admin_ga4_report_scope", { ...validScopeChecks, ...checks, reason });
  return null;
}

function serviceAccount(credentials: string | undefined) {
  if (!credentials) return null;
  try {
    const service = record(JSON.parse(credentials));
    if (service.type !== "service_account" || typeof service.client_email !== "string" ||
        !/^[a-z0-9._-]+@[a-z0-9.-]+\.gserviceaccount\.com$/i.test(service.client_email) ||
        typeof service.private_key !== "string" || !service.private_key.startsWith("-----BEGIN PRIVATE KEY-----")) return null;
    return { email: service.client_email, privateKey: service.private_key };
  } catch {
    return null;
  }
}

function scopeFor(context: Ga4Context) {
  const tenant = context.tenant;
  const publicUrl = URL.parse(context.publicUrl);
  const { GA4_ADMIN_TENANT_DOMAIN: configuredTenant, GA4_ADMIN_PROPERTY_ID: property,
    GA4_ADMIN_STREAM_ID: stream, GA4_ADMIN_LANDING_HOST: host, GA4_ADMIN_SERVICE_ACCOUNT_JSON: credentials,
    GA4_ADMIN_TIME_ZONE: timeZone = "America/Sao_Paulo", GA4_ADMIN_INSTALL_KEY_EVENT_SINCE: keyEventSince } = process.env;
  const service = serviceAccount(credentials);
  const configPresent = Boolean(configuredTenant && property && stream && host && credentials);
  const tenantMatches = Boolean(tenant && tenant === configuredTenant && publicUrl?.hostname === tenant);
  const hostValid = Boolean(publicUrl?.protocol === "https:" && !publicUrl.username && !publicUrl.password &&
    host && /^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/i.test(host));
  const propertyValid = Boolean(property && /^[1-9]\d{0,19}$/.test(property));
  const streamValid = Boolean(stream && /^[1-9]\d{0,19}$/.test(stream));
  const credentialValid = Boolean(service);
  const checks = { configPresent, tenantMatches, hostValid, propertyValid, streamValid, credentialValid };
  if (!configuredTenant || !property || !stream || !host || !credentials) return rejectScope("config_missing", checks);
  if (!hostValid) return rejectScope("host_invalid", checks);
  if (!tenant || !tenantMatches) return rejectScope("tenant_mismatch", checks);
  if (!propertyValid) return rejectScope("property_invalid", checks);
  if (!streamValid) return rejectScope("stream_invalid", checks);
  if (!service) return rejectScope("credential_invalid", checks);

  try {
    const attribution = record(JSON.parse(process.env.GA4_ADMIN_ATTRIBUTION || "{}"));
    const sources = [...new Set(["(direct)", "(not set)", "google", "bing", "duckduckgo", ...attributionList(attribution.sources)])];
    const media = [...new Set(["(none)", "(not set)", "organic", "referral", "email", "social", ...attributionList(attribution.media)])];
    const campaigns = [...new Set(attributionList(attribution.campaigns))];
    return {
      tenant, property, stream, host: host.toLowerCase(), timeZone, sources, media, campaigns,
      keyEventSince: keyEventSince && dateValue(keyEventSince) !== null ? keyEventSince : null,
      ...service,
      fingerprint: createHash("sha256").update(credentials).digest("hex"),
    };
  } catch {
    return rejectScope("attribution_invalid", checks);
  }
}

type Scope = NonNullable<ReturnType<typeof scopeFor>>;
type Endpoint = "token" | "batchRunReports" | "runReport";
type ResponseIssue = "response_contract_mismatch" | "sampling_or_empty";
type ReadReason = ResponseIssue | "token_http_error" | "report_http_error" | "timeout" |
  "transport_error" | "response_json_error" | "available";

async function post<T>(
  endpoint: Endpoint,
  url: string,
  body: string,
  headers: HeadersInit,
  signal: AbortSignal,
  parse: (data: Record<string, unknown>, reject: (issue?: ResponseIssue) => null) => T,
) {
  const startedAt = performance.now();
  let httpStatus: number | null = null;
  let reason: ReadReason = "transport_error";
  let responseIssue: ResponseIssue | undefined;
  const reject = (issue: ResponseIssue = "response_contract_mismatch") => {
    if (!responseIssue || issue === "response_contract_mismatch") responseIssue = issue;
    return null;
  };

  try {
    const response = await fetch(url, { method: "POST", body, headers, signal, cache: "no-store", redirect: "error" });
    httpStatus = response.status;
    if (!response.ok) {
      reason = endpoint === "token" ? "token_http_error" : "report_http_error";
      return null;
    }
    reason = "response_json_error";
    const data = record(await response.json());
    reason = "response_contract_mismatch";
    const result = parse(data, reject);
    reason = responseIssue ?? "available";
    return result;
  } catch {
    if (signal.aborted) reason = "timeout";
    return null;
  } finally {
    const metadata = {
      endpoint, httpStatus, durationMs: Math.round(performance.now() - startedAt),
      timedOut: signal.aborted, reason,
    };
    if (reason === "available") logServerInfo("admin_ga4_report_read", metadata);
    else logServerWarn("admin_ga4_report_read", metadata);
  }
}

async function accessToken(scope: Scope, signal: AbortSignal) {
  const now = Math.floor(Date.now() / 1000);
  const encode = (data: object) => Buffer.from(JSON.stringify(data)).toString("base64url");
  const claims = {
    iss: scope.email, scope: readonlyScope, aud: tokenUrl, iat: now, exp: now + 300,
  };
  const jwt = `${encode({ alg: "RS256", typ: "JWT" })}.${encode(claims)}`;
  let signature: Buffer;
  try {
    signature = sign("RSA-SHA256", Buffer.from(jwt), scope.privateKey);
  } catch {
    return rejectScope("credential_signing_error", { credentialValid: false });
  }
  const assertion = `${jwt}.${signature.toString("base64url")}`;
  const body = new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion });
  return post("token", tokenUrl, body.toString(), { "Content-Type": "application/x-www-form-urlencoded" }, signal, (token, reject) => {
    if (token.token_type !== "Bearer" || typeof token.access_token !== "string" ||
        !/^[A-Za-z0-9._~-]+$/.test(token.access_token)) return reject();
    return token.access_token;
  });
}

function filter(fieldName: string, values: readonly string[]): Filter {
  return { filter: { fieldName, inListFilter: { values: [...values], caseSensitive: true } } };
}

function request(report: Report, scope: Scope, range: Range) {
  const dimensions = report.dimensions.map(name => ({ name }));
  return {
    dateRanges: [range],
    dimensions,
    metrics: report.metrics.map(name => ({ name })),
    dimensionFilter: { andGroup: { expressions: [
      filter("hostName", [scope.host]), filter("streamId", [scope.stream]), filter("pagePath", ["/"]), ...report.filters,
    ] } },
    limit: report.limit,
    orderBys: dimensions.length ? [{ metric: { metricName: report.metrics[0] }, desc: true },
      ...dimensions.map(({ name }) => ({ dimension: { dimensionName: name } }))] : undefined,
  };
}

function reportRows(value: unknown, report: Report, timeZone: string, reject: (issue?: ResponseIssue) => null): Row[] | null {
  const response = record(value);
  const metadata = record(response.metadata);
  if (metadata.timeZone !== timeZone) return reject();
  if (metadata.subjectToThresholding || metadata.dataLossFromOtherRow ||
      metadata.emptyReason || (Array.isArray(metadata.samplingMetadatas) && metadata.samplingMetadatas.length)) return reject("sampling_or_empty");
  const namesMatch = (value: unknown, names: string[]) => names.length === 0 && value === undefined ||
    Array.isArray(value) && value.length === names.length && names.every((name, index) => record(value[index]).name === name);
  if (!namesMatch(response.dimensionHeaders, report.dimensions) || !namesMatch(response.metricHeaders, report.metrics)) return reject();
  const count = response.rowCount;
  const rows = response.rows ?? [];
  if (typeof count !== "number" || !Number.isSafeInteger(count) || count < 0 || (!report.top && count > report.limit) ||
      !Array.isArray(rows) || rows.length !== Math.min(count, report.limit)) return reject();
  const parsed: Row[] = [];
  for (const row of rows) {
    const { dimensionValues = [], metricValues } = record(row);
    if (!Array.isArray(dimensionValues) || !Array.isArray(metricValues) ||
        dimensionValues.length !== report.dimensions.length || metricValues.length !== report.metrics.length) return reject();
    const labels = dimensionValues.map(cell => record(cell).value);
    const numbers = metricValues.map(cell => record(cell).value);
    if (!labels.every((label): label is string => typeof label === "string") ||
        !numbers.every((value, index) => typeof value === "string" && (report.metrics[index] === "sessionKeyEventRate:install_click"
          ? /^(?:0(?:\.\d+)?|1(?:\.0+)?)$/.test(value)
          : /^\d+$/.test(value) && Number.isSafeInteger(Number(value))))) return reject();
    parsed.push({ labels, values: numbers.map(Number) });
  }
  return parsed;
}

function interpretEvents(rows: Row[] | null, range: Range): Ga4Result["events"] {
  if (!rows) return null;
  const daily = new Map<string, Daily>();
  const seen = new Set<string>();
  for (const { labels: [day, event], values: [count] } of rows) {
    const date = /^\d{8}$/.test(day) ? `${day.slice(0, 4)}-${day.slice(4, 6)}-${day.slice(6)}` : "";
    const key = `${date}:${event}`;
    if (dateValue(date) === null || date < range.startDate || date > range.endDate ||
        (event !== "page_view" && event !== "install_click") || seen.has(key)) return null;
    seen.add(key);
    const item = daily.get(date) ?? { date, views: 0, clicks: 0 };
    if (event === "page_view") item.views = count;
    else item.clicks = count;
    daily.set(date, item);
  }
  const days = [...daily.values()].sort((a, b) => a.date.localeCompare(b.date));
  const views = days.reduce((sum, item) => sum + item.views, 0);
  const clicks = days.reduce((sum, item) => sum + item.clicks, 0);
  return Number.isSafeInteger(views) && Number.isSafeInteger(clicks) ? { views, clicks, daily: days } : null;
}

function breakdown(rows: Row[] | null, allowed: string[][]) {
  if (!rows || rows.some(row => row.labels.some((label, index) => !allowed[index].includes(label)))) return null;
  return rows.map(row => ({ labels: row.labels, sessions: row.values[0] }));
}

async function load(scope: Scope, range: Range): Promise<Ga4Result | null> {
  const signal = AbortSignal.timeout(limits.timeout);
  try {
    const token = await accessToken(scope, signal);
    if (!token) return null;
    const headers = { Authorization: `Bearer ${token}`, "Content-Type": "application/json" };
    const base = reportsUrl + scope.property;
    const summary: Report = { dimensions: [], metrics: ["sessions", "activeUsers"], filters: [], limit: 1 };
    const trend: Report = { dimensions: ["date", "eventName"], metrics: ["eventCount"], filters: [filter("eventName", events)], limit: 60 };
    const traffic: Report = { dimensions: ["sessionSource", "sessionMedium"], metrics: ["sessions"],
      filters: [filter("sessionSource", scope.sources), filter("sessionMedium", scope.media)], limit: 10, top: true };
    const device: Report = { dimensions: ["deviceCategory"], metrics: ["sessions"],
      filters: [filter("deviceCategory", devices)], limit: devices.length };
    const campaign: Report = { dimensions: ["sessionManualCampaignName"], metrics: ["sessions"],
      filters: [filter("sessionManualCampaignName", scope.campaigns)], limit: 10, top: true };
    const reports = [summary, trend, traffic, device, ...(scope.campaigns.length ? [campaign] : [])];
    const body = JSON.stringify({ requests: reports.map(report => request(report, scope, range)) });
    const batch = await post("batchRunReports", base + ":batchRunReports", body, headers, signal, (data, reject) => {
      const rawReports = data.reports;
      if (!Array.isArray(rawReports) || rawReports.length !== reports.length) return reject();
      const [totalRows, eventRows, trafficRows, deviceRows, campaignRows = null] =
        reports.map((report, index) => reportRows(rawReports[index], report, scope.timeZone, reject));
      const first = totalRows?.[0]?.values;
      const totals = first ? { sessions: first[0], activeUsers: first[1] } : null;
      const landingEvents = interpretEvents(eventRows, range);
      const sources = breakdown(trafficRows, [scope.sources, scope.media]);
      const campaigns = breakdown(campaignRows, [scope.campaigns]);
      const deviceBreakdown = breakdown(deviceRows, [devices]);
      if ((eventRows && !landingEvents) || (trafficRows && !sources) ||
          (campaignRows && !campaigns) || (deviceRows && !deviceBreakdown)) reject();
      if (totalRows?.length === 0) reject("sampling_or_empty");
      if (!totals && !landingEvents && !sources && !campaigns && !deviceBreakdown) return null;
      return { totals, events: landingEvents, sources, campaigns, devices: deviceBreakdown };
    });
    if (!batch) return null;

    let installIntentRate: number | null = null;
    const sessions = batch.totals?.sessions;
    if (sessions && scope.keyEventSince && scope.keyEventSince <= range.startDate) {
      const rate: Report = { ...summary, metrics: ["sessions", "sessionKeyEventRate:install_click"] };
      try {
        installIntentRate = await post("runReport", base + ":runReport", JSON.stringify(request(rate, scope, range)), headers, signal, (data, reject) => {
          const rows = reportRows(data, rate, scope.timeZone, reject);
          if (!rows) return null;
          const values = rows[0]?.values;
          if (!values) return reject("sampling_or_empty");
          return values[0] === sessions ? values[1] : reject();
        });
      } catch {
        // The optional key event rate must not hide the rest of the report.
      }
    }
    return { range, timeZone: scope.timeZone, updatedAt: Date.now(), ...batch, installIntentRate };
  } catch {
    return null;
  }
}

export async function getGa4Landing(context: Ga4Context, period: Ga4Period) {
  const scope = scopeFor(context);
  if (!scope) return null;
  const now = Date.now();
  let range: Range;
  try { range = rangeFor(getGa4Period(period), scope.timeZone, now); } catch { return rejectScope("time_zone_invalid"); }
  const key = JSON.stringify([scope.tenant, scope.property, scope.stream, scope.host, scope.timeZone, scope.fingerprint,
    scope.sources, scope.media, scope.campaigns, scope.keyEventSince, range]);
  const existing = cache.get(key);
  if (existing && existing.expires > now) return existing.report;
  cache.delete(key);
  if (cache.size >= 64) {
    const oldest = cache.keys().next();
    if (!oldest.done) cache.delete(oldest.value);
  }
  const report = load(scope, range);
  const entry = { expires: now + limits.success, report };
  cache.set(key, entry);
  void report.then(result => { if (!result) entry.expires = Date.now() + limits.failure; });
  return report;
}
