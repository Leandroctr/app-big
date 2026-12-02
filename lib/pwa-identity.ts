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
