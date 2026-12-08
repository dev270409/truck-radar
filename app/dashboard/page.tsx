import { auth } from "@/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  FileText,
  PlayCircle,
  Radar,
  Route,
  Wallet,
} from "lucide-react";
import MetricCard from "@/components/ops/MetricCard";
import FleetOpsPanel from "@/components/ops/FleetOpsPanel";
import { ExceptionQueue } from "@/components/ops/ExceptionQueue";
import { DeadlinesCard } from "@/components/ops/DeadlinesCard";
import { RevenueForecastChart } from "@/components/ops/RevenueForecastChart";
import { getOperationsBriefing } from "@/lib/operations-briefing";

const eur = new Intl.NumberFormat("it-IT", {
  style: "currency",
  currency: "EUR",
  maximumFractionDigits: 0,
});

const pct = (value: number) => `${value.toFixed(1).replace(".", ",")}%`;

export default async function DashboardPage() {
  const session = await auth();
  if (!session?.user?.companyId) return null;
  if (session.user.role === "AUTISTA") redirect("/dashboard/autista");

  const briefing = await getOperationsBriefing(session.user.companyId);
  const next = briefing.exceptions[0] ?? null;
  const today = new Date();
  const dateLabelRaw = new Intl.DateTimeFormat("it-IT", {
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(today);
  const dateLabel = dateLabelRaw.charAt(0).toUpperCase() + dateLabelRaw.slice(1);

  const nextTone = next
    ? next.severity === "CRITICA"
      ? "var(--danger)"
      : next.severity === "ALTA"
        ? "var(--warning)"
        : next.severity === "MEDIA"
          ? "var(--brand)"
          : "var(--text-label)"
    : "var(--success)";

  const NextIcon = next
    ? next.id.includes("docs")
      ? FileText
      : next.id.includes("margin")
        ? Wallet
        : next.id.includes("trips") ||
            next.id.includes("pickups") ||
            next.id.includes("deliveries")
          ? Route
          : AlertTriangle
    : CheckCircle2;

  const avgMargin =
    briefing.kpis.avgMarginPct == null ? "—" : pct(briefing.kpis.avgMarginPct);
  const avgMarginHint =
    briefing.kpis.avgMarginEuro == null
      ? "Prezzo e costo non registrati"
      : `${eur.format(briefing.kpis.avgMarginEuro)} per viaggio`;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="ops-label">Control tower</p>
          <h1 className="font-display mt-1 text-[26px] font-semibold tracking-tight" style={{ color: "var(--text)" }}>
            Oggi
          </h1>
          <p className="mt-1 text-[13px]" style={{ color: "var(--text-soft)" }}>
            {dateLabel} · {briefing.companyName}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/dashboard/assistenza"
            className="inline-flex items-center gap-1.5 text-[11px] font-medium"
            style={{ color: "var(--text-label)" }}
          >
            <PlayCircle className="h-3.5 w-3.5" aria-hidden="true" />
            Guida rapida · 35 s
          </Link>
          <Link href="/dashboard/trips" className="ops-btn ops-btn--secondary ops-btn--sm">
            Apri i viaggi <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-[0.72fr_1.28fr]">
        <section
          className="ops-card flex flex-col justify-between gap-4 p-4"
          style={{
            borderColor: next
              ? `color-mix(in oklab, ${nextTone} 30%, var(--surface-border))`
              : "var(--surface-border)",
          }}
        >
          <div>
            <p className="ops-label">Prossima azione</p>
            <div className="mt-2 flex items-start gap-3">
              <span
                className="grid h-9 w-9 shrink-0 place-items-center rounded-[9px]"
                style={{
                  background: `color-mix(in oklab, ${nextTone} 12%, transparent)`,
                  color: nextTone,
                }}
              >
                <NextIcon className="h-4 w-4" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="font-display text-[15px] font-semibold" style={{ color: "var(--text)" }}>
                  {next?.title ?? "Tutto in ordine"}
                </p>
                <p className="mt-0.5 text-[12px] leading-5" style={{ color: "var(--text-soft)" }}>
                  {next?.detail ?? "Nessuna eccezione aperta sui dati disponibili."}
                </p>
                {next && (
                  <p className="mt-1 truncate font-mono text-[10px]" style={{ color: "var(--text-label-soft)" }}>
                    {next.evidence}
                  </p>
                )}
              </div>
            </div>
          </div>
          <Link
            href={next?.actionHref ?? "/dashboard/trips"}
            className={`ops-btn ${next ? "ops-btn--primary" : "ops-btn--secondary"} ops-btn--sm w-full`}
          >
            {next?.actionLabel ?? "Apri i viaggi"} <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </section>

        <section className="ops-card p-4 md:p-5">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span
                className="grid h-8 w-8 place-items-center rounded-[9px]"
                style={{ background: "var(--surface-soft)", color: "var(--brand)" }}
              >
                <Radar className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <h2 className="font-display text-[15px] font-semibold" style={{ color: "var(--text)" }}>
                  Analisi assistita
                </h2>
                <p className="mt-0.5 text-[11px]" style={{ color: "var(--text-label)" }}>
                  Dati reali, nessun valore inventato
                </p>
              </div>
            </div>
            <span className="chip chip-brand">Aggiornata ora</span>
          </div>

          <details className="mt-2 text-[10px]" style={{ color: "var(--text-label)" }}>
            <summary className="cursor-pointer font-medium">Fonti e metodo</summary>
            <p className="mt-1 max-w-2xl leading-4">
              Le frasi sono calcolate da regole sui dati: rendiconti, viaggi, documenti, scadenze e
              flotta. La previsione usa una regressione lineare sugli ultimi 6 mesi disponibili e un
              intervallo dell&apos;80%; la confidenza dipende da copertura e variabilità. Nessun dato
              viene inventato.
            </p>
          </details>

          <ul className="mt-3 divide-y" style={{ borderColor: "var(--surface-border)" }}>
            {briefing.insights.map((insight) => {
              const tone =
                insight.tone === "warning"
                  ? "var(--warning)"
                  : insight.tone === "positive"
                    ? "var(--success)"
                    : "var(--brand)";
              return (
                <li key={insight.id} className="py-3 first:pt-0 last:pb-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full" style={{ background: tone }} aria-hidden="true" />
                    <p className="text-[13px] font-semibold" style={{ color: "var(--text)" }}>
                      {insight.title}
                    </p>
                    {insight.id === "forecast" && (
                      <span
                        className={`chip ${
                          insight.confidence === "ALTA"
                            ? "chip-success"
                            : insight.confidence === "MEDIA"
                              ? "chip-warning"
                              : "chip-brand"
                        }`}
                      >
                        Confidenza {insight.confidence.toLowerCase()}
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-[12px] leading-5" style={{ color: "var(--text-soft)" }}>
                    {insight.body}
                  </p>
                  <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2">
                    <p className="font-mono text-[10px]" style={{ color: "var(--text-label-soft)" }}>
                      {insight.evidence}
                    </p>
                    <Link
                      href={insight.actionHref}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold"
                      style={{ color: "var(--brand)" }}
                    >
                      {insight.actionLabel}
                      <ArrowRight className="h-3 w-3" aria-hidden="true" />
                    </Link>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      </div>

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <MetricCard
          label="Viaggi in carico"
          value={String(briefing.kpis.todayTrips)}
          hint={`${briefing.kpis.unassigned} da assegnare`}
          icon={<Route className="h-[18px] w-[18px]" />}
        />
        <MetricCard
          label="A rischio"
          value={String(briefing.kpis.atRisk)}
          hint="ritiri o consegne oltre data"
          icon={<AlertTriangle className="h-[18px] w-[18px]" />}
        />
        <MetricCard
          label="DDT/POD mancanti"
          value={String(briefing.kpis.missingDocs)}
          hint="su viaggi completati"
          icon={<FileText className="h-[18px] w-[18px]" />}
        />
        <MetricCard
          label="Margine medio"
          value={avgMargin}
          hint={avgMarginHint}
          icon={<Wallet className="h-[18px] w-[18px]" />}
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.55fr_1fr]">
        <RevenueForecastChart forecast={briefing.forecast} />
        <ExceptionQueue
          exceptions={briefing.exceptions.slice(0, 6)}
          total={briefing.exceptions.length}
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.55fr_1fr]">
        <FleetOpsPanel rows={briefing.fleetRows} />
        <DeadlinesCard docs={briefing.expiringDocs} />
      </div>
    </div>
  );
}
