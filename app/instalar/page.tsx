import type { Metadata } from "next";
import { PwaInstallPage } from "@/components/pwa-install-page";
import { getAppSettings } from "@/lib/app-settings.server";
import { type AppSettings } from "@/lib/app-settings";
import { resolvePwaIdentity } from "@/lib/pwa-identity";
import { getInstallUrl } from "@/lib/pwa-install";
import { installBrandByDomain, type InstallBrand } from "@/lib/pwa-install-brand";
import { getPwaInstallIcons } from "@/lib/pwa-install-icons";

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
    iconUrl: getPwaInstallIcons(settings).icon192,
    themeColor: identity.themeColor,
    backgroundColor: identity.backgroundColor,
    installUrl: getInstallUrl(settings.publicUrl),
  };
}

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getAppSettings();
  const name = settings.appShortName || settings.appName;
  const { favicon, apple } = getPwaInstallIcons(settings);

  return {
    title: `Instalar ${name}`,
    icons: {
      icon: favicon,
      apple: { url: apple.href, sizes: apple.sizes },
    },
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
