import { AdminShell } from "@/components/admin-shell";
import { redirect } from "next/navigation";
import { AdminSettingsForm } from "@/components/admin-settings-form";
import { getAppSettings } from "@/lib/app-settings.server";
import { requireTenantAccess } from "@/lib/admin-identity.server";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  const currentAdmin = await requireTenantAccess();
  if (!currentAdmin) {
    redirect("/admin/login");
  }

  const settings = await getAppSettings();

  return (
    <AdminShell section="settings" title="Configurações" description="Identidade e configurações do PWA." superAdmin={currentAdmin.role === "super_admin"}>
      <AdminSettingsForm initialSettings={settings} />
    </AdminShell>
  );
}
