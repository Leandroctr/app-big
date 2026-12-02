import type { MetadataRoute } from "next";
import { resolvePwaIdentity } from "@/lib/pwa-identity";
import { getAppSettings } from "@/lib/app-settings.server";

export const dynamic = "force-dynamic";

function getMimeType(url: string): string | undefined {
  const pathname = url.split(/[?#]/, 1)[0].toLowerCase();
  if (pathname.endsWith(".png")) return "image/png";
  if (pathname.endsWith(".webp")) return "image/webp";
  if (pathname.endsWith(".svg")) return "image/svg+xml";
  return undefined;
}

export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const settings = await getAppSettings();

  const { icon192Url: icon192Src, icon512Url: icon512Src } = resolvePwaIdentity(settings);

  return {
    name: settings.appName,
    short_name: settings.appShortName,
    description: settings.appDescription,
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: settings.backgroundColor,
    theme_color: settings.themeColor,
    icons: [
      {
        src: icon192Src,
        sizes: "192x192",
        type: getMimeType(icon192Src),
        purpose: "any",
      },
      {
        src: icon512Src,
        sizes: "512x512",
        type: getMimeType(icon512Src),
        purpose: "any",
      },
    ],
  };
}
