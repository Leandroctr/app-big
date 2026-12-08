import Link from "next/link";
import { redirect } from "next/navigation";
import { AdminAppPreview } from "@/components/admin-app-preview";
import { AdminPushChart } from "@/components/admin-push-chart";
import { AdminPushForm } from "@/components/admin-push-form";
import { AdminShell } from "@/components/admin-shell";
import { getAdminBrand } from "@/lib/admin-brand.server";
import { requireTenantAccess } from "@/lib/admin-identity.server";
import { getAdminPushOverview } from "@/lib/admin-push-overview.server";
import { getAppSettings } from "@/lib/app-settings.server";

export const dynamic = "force-dynamic";

const number = new Intl.NumberFormat("pt-BR");
const campaignStatus: Record<string, string> = { sent: "Enviada", failed: "Falhou", pending: "Pendente", sending: "Enviando" };
const date = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short", timeZone: "America/Sao_Paulo" });
const formatNumber = (value: number | null) => value === null ? "Indisponível" : number.format(value);

function sum(days: { count: number | null }[] | undefined) {
  if (!days?.length || days.some(day => day.count === null)) return null;
  return days.reduce((total, day) => total + (day.count ?? 0), 0);
}

function Campaigns({ items }: { items: Awaited<ReturnType<typeof getAdminPushOverview>>["campaigns"] }) {
  return items === null ? <p>Histórico indisponível.</p> : items.length === 0 ? <p>Nenhuma campanha registrada.</p> : (
    <ul className="campaigns">
      {items.map(item => (
        <li key={item.id}>
          <span className="campaign-icon" aria-hidden="true">↗</span>
          <span>
            <strong>{item.title}</strong>
            <small>{date.format(new Date(item.sent_at ?? item.created_at))} · {item.recipient_count === null ? "Destinatários indisponíveis" : `${number.format(item.recipient_count)} destinatários`}</small>
          </span>
          <span className={item.status === "sent" ? "status sent" : item.status === "failed" ? "status failed" : "status"}>
            {campaignStatus[item.status] ?? item.status}
          </span>
        </li>
      ))}
    </ul>
  );
}

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  const currentAdmin = await requireTenantAccess();
  if (!currentAdmin) redirect("/admin/login");

  const { view } = await searchParams;
  const superAdmin = currentAdmin.role === "super_admin";
  const settings = await getAppSettings();

  if (view === "vip") {
    return (
      <AdminShell section="vip" title="Clube VIP" description="Oferta de notificações no onboarding da marca." superAdmin={superAdmin}>
        <div className="panel-grid">
          <article className="card"><h2>Oferta do Clube VIP</h2><p>Configuração de notificações: {settings.notificationsEnabled ? "habilitada" : "desabilitada"}.</p><Link className="subtle-link" href="/admin/settings">Abrir configurações</Link></article>
          <article className="card"><h2>Indicadores de adesão</h2><p>Indisponíveis. As inscrições registradas não medem apresentações da oferta nem ativações confirmadas.</p></article>
        </div>
      </AdminShell>
    );
  }

  if (view === "analytics") {
    return (
      <AdminShell section="analytics" title="Analytics" description="Indicadores da marca" superAdmin={superAdmin}>
        <div className="panel-grid">
          <article className="card">
            <h2>Web Push</h2>
            <p>Aguardando integração com o OneSignal.</p>
            <ul><li>Inscrições ativas</li><li>Novas adesões e desativações observadas</li><li>Entregas, cliques e CTR</li></ul>
          </article>
          <article className="card">
            <h2>Landings e aquisição</h2>
            <p>Aguardando integrações autorizadas de Analytics e mídia.</p>
            <ul><li>Acessos e origem dos acessos</li><li>Cliques em instalar e taxa de clique</li><li>Campanhas publicitárias</li></ul>
          </article>
        </div>
      </AdminShell>
    );
  }

  const notifications = view === "notifications";
  const overview = await getAdminPushOverview(settings.tenantDomain, !notifications, true);
  const brand = await getAdminBrand();
  if (notifications) {
    return (
      <AdminShell section="notifications" title="Notificações" description="Acompanhe e envie campanhas de push da marca." superAdmin={superAdmin}>
        <div className="panel-grid">
          <article className="card"><h2>Histórico de campanhas</h2><Campaigns items={overview.campaigns} /></article>
          <article className="card" id="nova-campanha"><h2>Nova campanha</h2><p>Revise a marca e o destino antes de confirmar.</p><AdminPushForm brand={brand} estimate={overview.estimate} /></article>
        </div>
      </AdminShell>
    );
  }

  const metrics = [
    ["Inscrições registradas", overview.total, "Total de registros de push"],
    ["Novos registros hoje", sum(overview.series?.slice(-1)), "Primeiros registros no dia"],
    ["Novos registros em 7 dias", sum(overview.series?.slice(-7)), "Primeiros registros no período"],
    ["Novos registros em 30 dias", sum(overview.series ?? undefined), "Primeiros registros no período"],
  ] as const;

  return (
    <AdminShell section="dashboard" title={brand.name} description={brand.domain || "Visão geral"} superAdmin={superAdmin}>
      <section className="bento" aria-label="Visão geral do aplicativo">
        <AdminAppPreview brand={brand} />
        <div className="stats span2" aria-label="Resumo de inscrições">
          {metrics.map(([label, value, detail]) => (
            <article className="card metric" key={label}>
              <span>{label}</span>
              <strong className={value === null ? "unavailable" : undefined}>{formatNumber(value)}</strong>
              <small>{detail}</small>
            </article>
          ))}
        </div>
        <div className="span2"><AdminPushChart days={overview.series} /></div>
        <article className="card span2">
          <h2>Push rápido</h2>
          <p>Destino: {brand.name}</p>
          <details className="quick-push">
            <summary>Preparar campanha</summary>
            <AdminPushForm brand={brand} estimate={overview.estimate} />
          </details>
        </article>
        <article className="card span2"><h2>Campanhas recentes</h2><p>Histórico de notificações</p><Campaigns items={overview.campaigns?.slice(0, 3) ?? null} /><Link className="subtle-link" href="/admin?view=notifications">Ver notificações →</Link></article>
        <article className="card"><h2>Sincronizações recentes</h2><p className="large-value">{formatNumber(overview.synced)}</p><p>Registros com última sincronização nas últimas 24 horas.</p></article>
        <article className="card"><h2>Inscrições Web Push ativas</h2><p className="large-value">Indisponível</p><p>Aguardando integração autorizada com o OneSignal.</p></article>
      </section>
    </AdminShell>
  );
}
