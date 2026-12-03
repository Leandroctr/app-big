import type { AppSettings } from "@/lib/app-settings";

const approvedLogo = "/pwa/bigpix-blue-logo.png";

function assetPath(src: string) {
  try {
    return new URL(src, "https://pwa.app-bigpix.com").pathname.toLowerCase();
  } catch {
    return "";
  }
}

function resolveBrandLogo(logo: string, icon192: string, icon512: string) {
  const path = logo.trim() ? assetPath(logo) : "";
  const isInstallIcon = path === assetPath(icon192) || path === assetPath(icon512) ||
    /(?:^|[-/])bigpix-(?:icon-|blue-)?(?:192|512)(?:x(?:192|512))?[.](?:png|webp|ico)$/.test(path);
  return path && !isInstallIcon ? logo : approvedLogo;
}

export function resolvePwaIdentity(settings: AppSettings) {
  return {
    appName: settings.appName,
    logoUrl: resolveBrandLogo(settings.logoUrl, settings.icon192Url, settings.icon512Url),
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
    const identity = Object.fromEntries(Object.entries(fallback).map(([key, value]) => [
      key, typeof snapshot[key] === "string" && snapshot[key].length <= 4096 ? snapshot[key] : value,
    ])) as VisualIdentity;
    identity.logoUrl = resolveBrandLogo(identity.logoUrl, identity.icon192Url, identity.icon512Url);
    return identity;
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
