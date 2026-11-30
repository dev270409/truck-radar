"use client";

import { soonPage } from "@/components/soon/soon-pages";
import { useEffect, useState } from "react";
import Link from "next/link";
import {
  BarChart3,
  Loader2,
  Download,
  Filter,
  TrendingUp,
  PieChart,
  Users,
  Building2,
  CalendarDays,
} from "lucide-react";
import { label } from "@/lib/labels";

interface ReportData {
  totali: {
    viaggi: number;
    fatturato: number;
    costi: number;
    margine: number;
    prezzoMedio: number;
  };
  byStatus: { status: string; count: number }[];
  serieMensile: { mese: string; viaggi: number; fatturato: number; costo: number }[];
  topClienti: { cliente: string; viaggi: number; fatturato: number }[];
  topAutisti: { autista: string; viaggi: number; fatturato: number }[];
}

const eur = (n: number) =>
  new Intl.NumberFormat("it-IT", { style: "currency", currency: "EUR" }).format(n);

const STATUS_COLORS: Record<string, string> = {
  DA_ASSEGNARE: "bg-[var(--surface-strong)]",
  ASSEGNATO: "bg-blue-500",
  IN_CORSO: "bg-amber-500",
  COMPLETATO: "bg-emerald-500",
  ANNULLATO: "bg-red-500",
  SUBAPPALTATO: "bg-[var(--brand)]",
};

const STATUSES = [
  "DA_ASSEGNARE",
  "ASSEGNATO",
  "IN_CORSO",
  "COMPLETATO",
  "ANNULLATO",
  "SUBAPPALTATO",
];

function buildQuery(da: string, a: string, status: string) {
  const p = new URLSearchParams();
  if (da) p.set("da", da);
  if (a) p.set("a", a);
  if (status) p.set("status", status);
  const q = p.toString();
  return q ? `?${q}` : "";
}

function Original_ReportiPage() {
  const [data, setData] = useState<ReportData | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [da, setDa] = useState("");
  const [a, setA] = useState("");
  const [status, setStatus] = useState("");

  const fetchData = async (q: string) => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/reporti${q}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Errore nel caricamento");
      setData(json);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData("");
  }, []);

  const applyFilters = (e: React.FormEvent) => {
    e.preventDefault();
    fetchData(buildQuery(da, a, status));
  };

  const exportUrl = `/api/reporti/export${buildQuery(da, a, status)}`;
  const maxStatus = data ? Math.max(...data.byStatus.map((s) => s.count), 1) : 1;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-[var(--text)] flex items-center">
            <BarChart3 className="w-6 h-6 mr-2.5 text-[var(--brand)]" /> Centro Dati & Report
          </h1>
          <p className="text-sm text-[var(--text-label)] mt-1">
            KPI della flotta, distribuzione per stato, top clienti/autisti ed export CSV.
          </p>
        </div>
        <a
          href={exportUrl}
          className="bg-[var(--brand)] hover:bg-[var(--brand-strong)] text-white text-sm font-semibold px-4 py-2.5 rounded-xl   flex items-center space-x-2 transition"
        >
          <Download className="w-4 h-4" />
          <span>Esporta CSV</span>
        </a>
      </div>

      <section className="bg-[var(--surface)] border border-[var(--surface-border)] rounded-xl p-5">
        <h2 className="text-sm font-semibold text-[var(--text)]">Strumenti di controllo</h2>
        <p className="text-xs text-[var(--text-label)] mt-1">Funzioni periodiche raccolte qui per lasciare l&apos;operatività quotidiana più semplice.</p>
        <div className="mt-4 flex flex-wrap gap-2">
          {[
            ["/dashboard/analytics", "Analytics flotta"],
            ["/dashboard/economia", "Economia e payout"],
            ["/dashboard/esg", "Report ESG"],
            ["/dashboard/badges", "Badge aziendali"],
            ["/dashboard/kyc", "Verifica KYC"],
          ].map(([href, label]) => (
            <Link key={href} href={href} className="rounded-xl border border-[var(--surface-border)] bg-[var(--surface-soft)] px-3 py-2 text-xs font-semibold text-[var(--text-soft)] hover:border-[var(--brand)] hover:text-white transition">
              {label}
            </Link>
          ))}
        </div>
      </section>

      {/* Filters */}
      <form
        onSubmit={applyFilters}
        className="bg-[var(--surface)] border border-[var(--surface-border)] p-4 rounded-xl flex flex-wrap items-end gap-4 text-sm"
      >
        <div>
          <label className="block text-xs font-semibold text-[var(--text-soft)]  mb-1">Dal</label>
          <input
            type="date"
            value={da}
            onChange={(e) => setDa(e.target.value)}
            className="bg-[var(--surface-soft)] border border-[var(--surface-border)] focus:border-[var(--brand)] rounded-xl px-3 py-2 text-[var(--text)] outline-none"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[var(--text-soft)]  mb-1">Al</label>
          <input
            type="date"
            value={a}
            onChange={(e) => setA(e.target.value)}
            className="bg-[var(--surface-soft)] border border-[var(--surface-border)] focus:border-[var(--brand)] rounded-xl px-3 py-2 text-[var(--text)] outline-none"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[var(--text-soft)]  mb-1">Stato</label>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="bg-[var(--surface-soft)] border border-[var(--surface-border)] focus:border-[var(--brand)] rounded-xl px-3 py-2 text-[var(--text)] outline-none"
          >
            <option value="">Tutti</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
        <button
          type="submit"
          className="bg-[var(--brand)] hover:bg-[var(--brand-strong)] text-white font-semibold px-4 py-2 rounded-xl flex items-center space-x-2 transition"
        >
          <Filter className="w-4 h-4" />
          <span>Applica</span>
        </button>
      </form>

      {error && (
        <div className="p-3 bg-red-950/60 border border-red-800 text-red-200 text-xs rounded-xl">{error}</div>
      )}

      {loading && !data ? (
        <div className="p-12 text-center text-[var(--text-label)] flex items-center justify-center space-x-2">
          <Loader2 className="w-5 h-5 animate-spin" />
          <span>Elaborazione report...</span>
        </div>
      ) : data ? (
        <>
          {/* KPI */}
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            {[
              { label: "Viaggi Totali", value: String(data.totali.viaggi), icon: <BarChart3 className="w-5 h-5" />, cls: "text-[var(--text)] bg-[var(--surface-strong)] border-[var(--surface-border)]" },
              { label: "Fatturato", value: eur(data.totali.fatturato), icon: <TrendingUp className="w-5 h-5" />, cls: "text-emerald-300 bg-emerald-950/80 border-emerald-800/60" },
              { label: "Costi Totale", value: eur(data.totali.costi), icon: <CalendarDays className="w-5 h-5" />, cls: "text-amber-300 bg-amber-950/80 border-amber-800/60" },
              { label: "Margine", value: eur(data.totali.margine), icon: <TrendingUp className="w-5 h-5" />, cls: "text-[var(--brand)] bg-[var(--surface-soft)] border-[var(--surface-border)]" },
              { label: "Prezzo Medio", value: eur(data.totali.prezzoMedio), icon: <PieChart className="w-5 h-5" />, cls: "text-sky-300 bg-sky-950/80 border-sky-800/60" },
            ].map((k) => (
              <div key={k.label} className={`p-4 bg-[var(--surface)] border-[var(--surface-border)] border rounded-xl ${k.cls}`}>
                <div className="flex items-center justify-between">
                  <p className="text-[11px] font-semibold   text-[var(--text-label)]">{k.label}</p>
                  {k.icon}
                </div>
                <p className={`text-xl font-semibold mt-2 ${k.cls.split(" ")[0]}`}>{k.value}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Status distribution */}
            <div className="p-6 bg-[var(--surface)] border border-[var(--surface-border)] rounded-xl">
              <h3 className="text-base font-semibold text-[var(--text)] mb-4 flex items-center">
                <PieChart className="w-5 h-5 mr-2 text-[var(--brand)]" /> Distribuzione per Stato
              </h3>
              {data.byStatus.length === 0 ? (
                <p className="text-sm text-[var(--text-label-soft)]">Nessun viaggio nel periodo selezionato.</p>
              ) : (
                <div className="space-y-2.5">
                  {data.byStatus.map((s) => (
                    <div key={s.status} className="flex items-center space-x-3 text-sm">
                      <span className="w-32 text-xs font-semibold text-[var(--text-soft)]">{label(s.status)}</span>
                      <div className="flex-1 bg-[var(--surface-soft)] h-2.5 rounded-full overflow-hidden border border-[var(--surface-border)]">
                        <div
                          className={`h-full ${STATUS_COLORS[s.status] ?? "bg-[var(--text-label)]"}`}
                          style={{ width: `${(s.count / maxStatus) * 100}%` }}
                        />
                      </div>
                      <span className="w-6 text-right font-mono text-xs text-[var(--text-label)]">{s.count}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Monthly series */}
            <div className="p-6 bg-[var(--surface)] border border-[var(--surface-border)] rounded-xl">
              <h3 className="text-base font-semibold text-[var(--text)] mb-4 flex items-center">
                <CalendarDays className="w-5 h-5 mr-2 text-emerald-400" /> Andamento Mensile
              </h3>
              {data.serieMensile.length === 0 ? (
                <p className="text-sm text-[var(--text-label-soft)]">Nessun dato nel periodo selezionato.</p>
              ) : (
                <div className="space-y-2">
                  {data.serieMensile.map((m) => (
                    <div key={m.mese} className="p-2.5 bg-[var(--surface-soft)] border border-[var(--surface-border)] rounded-lg flex items-center justify-between text-sm">
                      <span className="font-mono font-semibold text-[var(--text)]">
                        {m.mese.replace("-", " / ")}
                      </span>
                      <span className="text-xs text-[var(--text-label)]">{m.viaggi} viaggi</span>
                      <span className="font-semibold text-emerald-300">{eur(m.fatturato)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Top clienti */}
            <div className="p-6 bg-[var(--surface)] border border-[var(--surface-border)] rounded-xl">
              <h3 className="text-base font-semibold text-[var(--text)] mb-4 flex items-center">
                <Building2 className="w-5 h-5 mr-2 text-sky-400" /> Top Clienti per Fatturato
              </h3>
              <div className="space-y-2">
                {data.topClienti.map((c, i) => (
                  <div key={c.cliente} className="p-3 bg-[var(--surface-soft)] border border-[var(--surface-border)] rounded-lg flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <span className="w-6 h-6 bg-sky-950/80 border border-sky-800/60 rounded-md text-[11px] font-semibold text-sky-300 flex items-center justify-center">
                        {i + 1}
                      </span>
                      <div>
                        <p className="text-sm font-semibold text-[var(--text)]">{c.cliente}</p>
                        <p className="text-[11px] text-[var(--text-label-soft)]">{c.viaggi} viaggi</p>
                      </div>
                    </div>
                    <span className="font-semibold text-sky-300 text-sm">{eur(c.fatturato)}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Top autisti */}
            <div className="p-6 bg-[var(--surface)] border border-[var(--surface-border)] rounded-xl">
              <h3 className="text-base font-semibold text-[var(--text)] mb-4 flex items-center">
                <Users className="w-5 h-5 mr-2 text-amber-400" /> Top Autisti per Viaggi
              </h3>
              <div className="space-y-2">
                {data.topAutisti.map((atu, i) => (
                  <div key={`${atu.autista}-${i}`} className="p-3 bg-[var(--surface-soft)] border border-[var(--surface-border)] rounded-lg flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <span className="w-6 h-6 bg-amber-950/80 border border-amber-800/60 rounded-md text-[11px] font-semibold text-amber-300 flex items-center justify-center">
                        {i + 1}
                      </span>
                      <div>
                        <p className="text-sm font-semibold text-[var(--text)]">{atu.autista}</p>
                        <p className="text-[11px] text-[var(--text-label-soft)]">{eur(atu.fatturato)} fatturato</p>
                      </div>
                    </div>
                    <span className="font-semibold text-amber-300 text-sm">
                      {atu.viaggi} {atu.viaggi === 1 ? "viaggio" : "viaggi"}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}

/** Wrapper SOON: mostra l'anteprima "In arrivo"; la pagina originale resta invariata sopra. */
export default function ReportiPage() {
  return soonPage("reporti");
}
