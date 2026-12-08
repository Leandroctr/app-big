import Link from "next/link";
import { Suspense } from "react";
import { getGa4Landing, type Ga4Context, type Ga4Period, type Ga4Result } from "@/lib/admin-ga4.server";

const number = new Intl.NumberFormat("pt-BR");
const percent = new Intl.NumberFormat("pt-BR", { style: "percent", maximumFractionDigits: 2 });
const periods = [
  ["today", "Hoje"],
  ["7d", "Últimos 7 dias"],
  ["30d", "Últimos 30 dias"],
] as const;
const deviceLabels: Record<string, string> = {
  desktop: "Computador", mobile: "Celular", tablet: "Tablet", "(not set)": "Categoria não informada",
};

function formatDay(iso: string) {
  return iso.split("-").reverse().join("/");
}

function SessionBreakdown({ title, rows, labels }: {
  title: string; rows: Ga4Result["sources"]; labels?: Record<string, string>;
}) {
  return <details className="quick-push">
    <summary>{title}</summary>
    {rows === null ? <p>Indisponível</p> : rows.length ? (
      <ul>
        {rows.map(({ labels: dimensions, sessions }) =>
          <li key={JSON.stringify(dimensions)}>{dimensions.map(value => labels?.[value] ?? value).join(" / ")} · {number.format(sessions)} sessões</li>)}
      </ul>
    ) : <p>Nenhuma sessão no recorte.</p>}
  </details>;
}

async function LandingReport({ context, period }: { context: Ga4Context; period: Ga4Period }) {
  const report = await getGa4Landing(context, period);
  if (!report) return <p>Indisponível</p>;
  const show = (count: number | undefined) => count === undefined ? "Indisponível" : number.format(count);
  const rate = report.installIntentRate === null ? "Indisponível" : percent.format(report.installIntentRate);
  const updatedAt = new Intl.DateTimeFormat("pt-BR", {
    timeZone: report.timeZone, dateStyle: "short", timeStyle: "short",
  }).format(report.updatedAt);
  const metrics = [
    ["Visualizações da landing", show(report.events?.views)],
    ["Sessões", show(report.totals?.sessions)],
    ["Usuários ativos no GA4", show(report.totals?.activeUsers)],
    ["Cliques em instalar", show(report.events?.clicks)],
    ["Taxa de sessões com intenção de instalação", rate],
  ];
  const daily = report.events?.daily;
  return <>
    <p>{formatDay(report.range.startDate)} a {formatDay(report.range.endDate)} · Consulta: {updatedAt} ({report.timeZone})</p>
    <dl>
      {metrics.map(([label, value]) => <div key={label}><dt>{label}</dt><dd><strong>{value}</strong></dd></div>)}
    </dl>
    <p>Cliques em instalar medem intenção. Usuários ativos são definidos pelo GA4.</p>
    <details className="quick-push">
      <summary>Evolução diária</summary>
      {daily === undefined ? <p>Indisponível</p> : daily.length ? <ul>{daily.map(day =>
        <li key={day.date}>{formatDay(day.date)} · {number.format(day.views)} visualizações · {number.format(day.clicks)} cliques</li>,
      )}</ul> : <p>Nenhum evento no período.</p>}
    </details>
    <SessionBreakdown title="Origens e mídias reconhecidas" rows={report.sources} />
    <SessionBreakdown title="Campanhas por UTMs aprovadas" rows={report.campaigns} />
    <SessionBreakdown title="Sessões por dispositivo" rows={report.devices} labels={deviceLabels} />
  </>;
}

export function AdminGa4Report({ context, period }: { context: Ga4Context; period: Ga4Period }) {
  return <article className="card">
    <h2>Landings e aquisição</h2>
    <p>Fonte: Google Analytics 4 · Visitas com consentimento. Os dados de hoje podem estar incompletos.</p>
    <nav className="top-actions" aria-label="Período do GA4">
      {periods.map(([id, title]) => <Link className="top-link" key={id} href={`/admin?view=analytics&period=${id}`}
        aria-current={period === id ? "true" : undefined}>{title}</Link>)}
    </nav>
    <Suspense key={period} fallback={<p>Consultando GA4…</p>}>
      <LandingReport context={context} period={period} />
    </Suspense>
  </article>;
}
