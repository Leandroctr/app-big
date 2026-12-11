import { AdminShell } from "@/components/admin-shell";
import { redirect } from "next/navigation";
import { AdminAdminsForm } from "@/components/admin-admins-form";
import { AdminAdminsTable } from "@/components/admin-admins-table";
import { getAdminPageRedirect, requireSuperAdmin } from "@/lib/admin-identity.server";
import { listAdminUsers, listTenantDomains } from "@/lib/admin-directory.server";

export const dynamic = "force-dynamic";

// Nao ligada ao menu principal do /admin dos outros PWAs por decisao
// arquitetural: esta tela existe somente no app-big/BigPix (ver
// docs/ADMIN_AUTH_PLAN.md, secao 6.13). requireSuperAdmin() protege o
// acesso; validado em produção contra o banco real.
export default async function AdminAdministradoresPage() {
  const currentAdmin = await requireSuperAdmin();

  if (!currentAdmin) {
    redirect(await getAdminPageRedirect());
  }

  const [admins, tenantDomains] = await Promise.all([
    listAdminUsers(),
    listTenantDomains(),
  ]);

  return (
    <AdminShell section="administrators" title="Administradores" superAdmin>
      <div className="grid gap-4">

        <section className="rounded-lg bg-white p-5 shadow-sm">
          <h2 className="mb-4 text-lg font-black">Novo administrador</h2>
          <AdminAdminsForm tenantDomains={tenantDomains} />
        </section>

        <section className="rounded-lg bg-white p-5 shadow-sm">
          <h2 className="mb-4 text-lg font-black">Administradores cadastrados</h2>
          <AdminAdminsTable admins={admins} tenantDomains={tenantDomains} />
        </section>
      </div>
    </AdminShell>
  );
}
