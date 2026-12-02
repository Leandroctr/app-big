import { connection } from "next/server";
import PwaLauncher from "@/components/pwa-launcher";
import { getAppSettings } from "@/lib/app-settings.server";
import { resolvePwaIdentity } from "@/lib/pwa-identity";

export default async function Home() {
  await connection();
  const settings = await getAppSettings();
  return <PwaLauncher firstFrame={resolvePwaIdentity(settings)} />;
}
