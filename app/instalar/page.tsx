import type { Metadata } from "next";
import { PwaInstallPage } from "@/components/pwa-install-page";
import { getAppSettings } from "@/lib/app-settings.server";
import { type AppSettings } from "@/lib/app-settings";
import { resolvePwaIdentity } from "@/lib/pwa-identity";
import { getInstallUrl } from "@/lib/pwa-install";
import { installBrandByDomain, type InstallBrand } from "@/lib/pwa-install-brand";

export const dynamic = "force-dynamic";

function getInstallBrand(settings: AppSettings): InstallBrand {
  const brand = Object.hasOwn(installBrandByDomain, settings.tenantDomain ?? "")
    ? installBrandByDomain[settings.tenantDomain ?? ""]
    : undefined;

  const identity = resolvePwaIdentity(settings);
  return {
    ...brand,
    name: settings.appShortName || identity.appName,
    logoUrl: identity.logoUrl,
    iconUrl: identity.icon192Url,
    themeColor: identity.themeColor,
    backgroundColor: identity.backgroundColor,
    installUrl: getInstallUrl(settings.publicUrl),
  };
}

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getAppSettings();
  const { name } = getInstallBrand(settings);
  const identity = resolvePwaIdentity(settings);

  return {
    title: `Instalar ${name}`,
    icons: { icon: identity.faviconUrl, apple: { url: identity.icon192Url, sizes: "192x192" } },
    description: `Instale ${name} pela experiência oficial do navegador.`,
    robots: {
      index: true,
      follow: false,
    },
  };
}

export default async function InstallPage() {
  return <PwaInstallPage brand={getInstallBrand(await getAppSettings())} />;
}
