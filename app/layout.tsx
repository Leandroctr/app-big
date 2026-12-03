import type { Metadata, Viewport } from "next";
import { resolvePwaIdentity } from "@/lib/pwa-identity";
import "./globals.css";
import { OneSignalInitializer } from "@/components/onesignal-initializer";
import { ServiceWorkerRegister } from "@/components/service-worker-register";
import { getFallbackAppSettings } from "@/lib/app-settings";

export function generateMetadata(): Metadata {
  const settings = getFallbackAppSettings();

  const identity = resolvePwaIdentity(settings);
  return {
    title: settings.appName,
    description: settings.appDescription,
    applicationName: settings.appName,
    manifest: "/manifest.webmanifest",
    metadataBase: settings.publicUrl ? new URL(settings.publicUrl) : undefined,
    icons: {
      icon: identity.faviconUrl,
      apple: {
        url: identity.icon192Url,
        sizes: "192x192",
      },
    },
    appleWebApp: {
      capable: true,
      statusBarStyle: "black-translucent",
      title: settings.appShortName,
    },
  };
}

export function generateViewport(): Viewport {
  return {
    themeColor: getFallbackAppSettings().themeColor,
    width: "device-width",
    initialScale: 1,
    viewportFit: "cover",
  };
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR">
      <body>
        <ServiceWorkerRegister />
        <OneSignalInitializer />
        {children}
      </body>
    </html>
  );
}
