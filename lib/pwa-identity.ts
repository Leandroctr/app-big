import type { AppSettings } from "@/lib/app-settings";

export function resolvePwaIdentity(settings: AppSettings) {
  return {
    appName: settings.appName,
    logoUrl: settings.logoUrl || "/pwa/bigpix-blue-logo.png",
    icon192Url: settings.icon192Url || "/icons/bigpix-blue-192.png",
    icon512Url: settings.icon512Url || "/icons/bigpix-blue-512.png",
    faviconUrl: settings.faviconUrl || "/icons/bigpix-blue-favicon.png",
    splashImageUrl: settings.splashImageUrl,
    themeColor: settings.themeColor,
    backgroundColor: settings.backgroundColor,
    splashTitle: settings.splashTitle,
    splashMessage: settings.splashMessage,
  };
}

const snapshotEvent = "bigpix-visual-identity";
type VisualIdentity = ReturnType<typeof resolvePwaIdentity>;

function snapshotKey(tenant: string) {
  return "bigpix:visual-identity:v1:" + tenant;
}

export function readVisualSnapshot(tenant: string): string | null {
  try {
    return tenant ? localStorage.getItem(snapshotKey(tenant)) : null;
  } catch {
    return null;
  }
}

export function subscribeVisualSnapshot(listener: () => void) {
  window.addEventListener("storage", listener);
  window.addEventListener(snapshotEvent, listener);
  return () => {
    window.removeEventListener("storage", listener);
    window.removeEventListener(snapshotEvent, listener);
  };
}

export function parseVisualSnapshot(raw: string | null, fallback: VisualIdentity): VisualIdentity {
  try {
    const snapshot = JSON.parse(raw ?? "null");
    if (!snapshot || typeof snapshot !== "object") return fallback;
    return Object.fromEntries(Object.entries(fallback).map(([key, value]) => [
      key, typeof snapshot[key] === "string" && snapshot[key].length <= 4096 ? snapshot[key] : value,
    ])) as VisualIdentity;
  } catch {
    return fallback;
  }
}

export function storeVisualSnapshot(tenant: string, settings: AppSettings) {
  if (!tenant || settings.tenantDomain !== tenant) return;
  try {
    const key = snapshotKey(tenant);
    const value = JSON.stringify(resolvePwaIdentity(settings));
    if (localStorage.getItem(key) === value) return;
    localStorage.setItem(key, value);
    window.dispatchEvent(new Event(snapshotEvent));
  } catch {
    // Storage is optional. The bundled identity remains available.
  }
}
