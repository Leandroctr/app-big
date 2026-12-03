import type { AppSettings } from "@/lib/app-settings";

const bigPixOrigin = "https://pwa.app-bigpix.com";
const legacyStorage = "https://myivwdbnpbuooncehwds.supabase.co/storage/v1/object/public/app-assets";

export const bigPixInstallIcons = {
  apple: "/icons/bigpix-app-v2-180.png",
  icon192: "/icons/bigpix-app-v2-192.png",
  icon512: "/icons/bigpix-app-v2-512.png",
  favicon: "/icons/bigpix-app-v2-32.png",
};

function currentAsset(url: string, approvedPath: string, knownLegacy: string[]) {
  return !url || url === approvedPath || url === bigPixOrigin + approvedPath ||
    knownLegacy.includes(url);
}

export function getPwaInstallIcons(settings: Pick<AppSettings,
  "tenantDomain" | "icon192Url" | "icon512Url" | "faviconUrl"
>) {
  const { tenantDomain, icon192Url, icon512Url, faviconUrl } = settings;
  const bigPix = tenantDomain === "pwa.app-bigpix.com";
  const standard192 = bigPix && currentAsset(icon192Url, "/icons/bigpix-blue-192.png", [
    "/icons/icon-192.svg",
    bigPixInstallIcons.icon192,
    bigPixOrigin + bigPixInstallIcons.icon192,
    legacyStorage + "/icon192/1783369725829-776f71a5-6163-493e-9a90-32531b303e55-android-chrome-192x192.png",
  ]);
  const standard512 = bigPix && currentAsset(icon512Url, "/icons/bigpix-blue-512.png", [
    "/icons/icon-512.svg",
    "/icons/bigpix-icon-512.png",
    "/brands/bigpix/icon.png",
  ]);
  const standardFavicon = bigPix && currentAsset(faviconUrl, "/icons/bigpix-blue-favicon.png", [
    "/favicon.ico",
    legacyStorage + "/favicon/1783369720664-b01fb403-2b71-4bfe-8e3a-120fab3caf40-favicon-32x32.png",
  ]);
  const icon192 = standard192 ? bigPixInstallIcons.icon192 : icon192Url || "/icons/bigpix-blue-192.png";

  return {
    icon192,
    icon512: standard512 ? bigPixInstallIcons.icon512 : icon512Url || "/icons/bigpix-blue-512.png",
    favicon: standardFavicon ? bigPixInstallIcons.favicon : faviconUrl || "/icons/bigpix-blue-favicon.png",
    apple: standard192
      ? { href: bigPixInstallIcons.apple, sizes: "180x180" }
      : { href: icon192, sizes: "192x192" },
  };
}
