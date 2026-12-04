import "server-only";

import { cache } from "react";
import { appConfig } from "@/lib/app-config";
import { extractHostname } from "@/lib/app-settings";
import { getAppSettings } from "@/lib/app-settings.server";

function tenantAsset(source: string, domain: string) {
  if (!source) return null;
  if (domain === "pwa.app-bigpix.com" &&
      ["/pwa/bigpix-blue-logo.png", "/icons/bigpix-blue-favicon.png", "/brands/bigpix/logo.png"].includes(source)) {
    return source;
  }

  try {
    const url = new URL(source);
    const storage = new URL(appConfig.supabaseUrl);
    if (url.protocol === "https:" && url.origin === storage.origin &&
        !url.username && !url.password && !url.search && !url.hash &&
        /^\/storage\/v1\/object\/public\/app-assets\/[a-z0-9/_-]+\.(png|jpe?g|webp|ico)$/i.test(url.pathname)) {
      return url.href;
    }
  } catch {
    // A missing or invalid brand asset falls back to the tenant name.
  }
  return null;
}

export const getAdminBrand = cache(async () => {
  const settings = await getAppSettings();
  const domain = extractHostname(appConfig.publicUrl);
  const matchesTenant = Boolean(domain && settings.tenantDomain === domain);
  return {
    name: matchesTenant ? settings.appName : appConfig.name,
    logo: matchesTenant ? tenantAsset(settings.logoUrl, domain) : null,
    favicon: matchesTenant ? tenantAsset(settings.faviconUrl, domain) : null,
  };
});
