import "server-only";

import { createHash } from "node:crypto";
import { normalizeOneSignalId } from "@/lib/request-security";

const apiOrigin = "https://api.onesignal.com";
const dayMs = 86_400_000;
const refreshMs = 5 * 60_000;
const timeoutMs = 1500;
const cache = new Map<string, { expires: number; value: Promise<unknown> }>();

type Scope = { appId: string; origin: string; key: string; cacheKey: string };
type Timed = { updatedAt: number };
type Stock = Timed & { active: number | null };
type Report = Timed & { delivered: number | null; clicks: number | null; ctr: number | null };

export type OneSignalMetricsConfig = {
  tenant: string | undefined;
  publicUrl: string;
  settingsAppId: string;
  deploymentAppId: string;
};

export type OneSignalCampaign = {
  id: string;
  status: string;
  created_at: string;
  onesignal_app_id: string | null;
  onesignal_notification_id: string | null;
};

function origin(value: unknown) {
  if (typeof value !== "string") return null;
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:" && !parsed.username && !parsed.password ? parsed.origin : null;
  } catch {
    return null;
  }
}

function getScope(config: OneSignalMetricsConfig): Scope | null {
  const key = process.env.ONESIGNAL_REST_API_KEY;
  if (process.env.ONESIGNAL_ADMIN_METRICS_ENABLED !== "true" || !key) return null;
  const appId = normalizeOneSignalId(config.settingsAppId);
  const publicOrigin = origin(config.publicUrl);
  if (!appId || appId !== normalizeOneSignalId(config.deploymentAppId) || !publicOrigin ||
      new URL(publicOrigin).hostname !== config.tenant) return null;

  const keyHash = createHash("sha256").update(key).digest("hex");
  return { appId, origin: publicOrigin, key, cacheKey: `${publicOrigin}:${appId}:${keyHash}` };
}

function aggregateCount(value: unknown) {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0 ? value : null;
}

async function readAggregate<T>(scope: Scope, path: string, parse: (value: Record<string, unknown>) => T | null) {
  try {
    const response = await fetch(new URL(path, apiOrigin), {
      method: "GET",
      headers: { Authorization: `Key ${scope.key}`, "Content-Type": "application/json" },
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!response.ok) return null;
    const data: unknown = await response.json();
    return data && typeof data === "object" && !Array.isArray(data)
      ? parse(data as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

function cached<T>(key: string, read: () => Promise<T | null>): Promise<T | null> {
  const now = Date.now();
  const existing = cache.get(key);
  if (existing && existing.expires > now) return existing.value as Promise<T | null>;
  cache.delete(key);
  if (cache.size >= 128) {
    const oldest = cache.keys().next();
    if (!oldest.done) cache.delete(oldest.value);
  }
  const value = read();
  const entry = { expires: now + refreshMs, value };
  cache.set(key, entry);
  void value.then(result => {
    if (!result) entry.expires = Date.now() + 30_000;
  });
  return value;
}

function readWebApp(scope: Scope): Promise<Stock | null> {
  return cached(`${scope.cacheKey}:app`, () => readAggregate(scope, `/apps/${scope.appId}`, app => {
    if (normalizeOneSignalId(app.id) !== scope.appId) return null;
    const webOrigins = [app.chrome_web_origin, app.safari_site_origin].filter(Boolean);
    if (!webOrigins.length || webOrigins.some(value => origin(value) !== scope.origin)) return null;
    const push = (app.channels as { push?: { enabled?: unknown; platforms?: unknown } } | null)?.push;
    if (push?.enabled !== true || !Array.isArray(push.platforms) ||
        !push.platforms.length || push.platforms.some(platform => platform !== "web")) return null;
    return { active: aggregateCount(app.messageable_players), updatedAt: Date.now() };
  }));
}

export async function getOneSignalStock(config: OneSignalMetricsConfig) {
  const scope = getScope(config);
  const stock = scope && await readWebApp(scope);
  return stock?.active == null ? null : { active: stock.active, updatedAt: stock.updatedAt };
}

export async function getOneSignalCampaignReports(config: OneSignalMetricsConfig, campaigns: OneSignalCampaign[]) {
  const scope = getScope(config);
  if (!scope) return new Map<string, Report | null>();
  const now = Date.now();
  const candidates = campaigns.flatMap(campaign => {
    const id = normalizeOneSignalId(campaign.onesignal_notification_id);
    const created = Date.parse(campaign.created_at);
    return id && campaign.status === "sent" && normalizeOneSignalId(campaign.onesignal_app_id) === scope.appId &&
      created <= now && created > now - 30 * dayMs ? [{ campaignId: campaign.id, id }] : [];
  });
  if (!candidates.length || !await readWebApp(scope)) return new Map<string, Report | null>();
  const reports = await Promise.all(candidates.map(async ({ campaignId, id }) => {
    const report = await cached(`${scope.cacheKey}:message:${id}`, () =>
      readAggregate(scope, `/notifications/${id}?app_id=${scope.appId}`, message => {
        if (normalizeOneSignalId(message.id) !== id || normalizeOneSignalId(message.app_id) !== scope.appId) return null;
        const delivered = aggregateCount(message.successful);
        const clicks = aggregateCount(message.converted);
        if (delivered === null && clicks === null) return null;
        return {
          delivered,
          clicks,
          ctr: delivered && clicks !== null ? clicks / delivered : null,
          updatedAt: Date.now(),
        };
      }));
    return [campaignId, report] as const;
  }));
  return new Map(reports);
}
