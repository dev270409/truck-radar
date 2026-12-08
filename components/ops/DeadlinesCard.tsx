import Link from "next/link";
import { ArrowRight, CalendarClock } from "lucide-react";
import type { ExpiringDocument } from "@/lib/operations-briefing";

const dateFmt = new Intl.DateTimeFormat("it-IT", { day: "2-digit", month: "short" });

export function DeadlinesCard({ docs }: { docs: ExpiringDocument[] }) {
  return (
    <section className="ops-card min-w-0 p-4 md:p-5">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="font-display flex items-center gap-2 text-[15px] font-semibold" style={{ color: "var(--text)" }}>
            <CalendarClock className="h-4 w-4" style={{ color: "var(--warning)" }} aria-hidden="true" />
            Scadenze documenti
          </h2>
          <p className="mt-0.5 text-[11px]" style={{ color: "var(--text-label)" }}>
            Documenti mezzi scaduti o in scadenza
          </p>
        </div>
        <Link href="/dashboard/scadenze" className="inline-flex items-center gap-1 text-[11px] font-semibold" style={{ color: "var(--brand)" }}>
          Apri <ArrowRight className="h-3 w-3" aria-hidden="true" />
        </Link>
      </div>

      {docs.length === 0 ? (
        <p className="mt-4 text-sm" style={{ color: "var(--text-soft)" }}>
          Nessun documento in scadenza nei prossimi 30 giorni.
        </p>
      ) : (
        <ul className="mt-3 divide-y" style={{ borderColor: "var(--surface-border)" }}>
          {docs.map((document) => (
            <li key={document.id} className="flex items-center justify-between gap-3 py-2.5">
              <div className="min-w-0">
                <p className="font-mono text-[12px] font-semibold" style={{ color: "var(--text)" }}>
                  {document.targa}
                </p>
                <p className="truncate text-[11px]" style={{ color: "var(--text-label)" }}>
                  {document.tipo} · {dateFmt.format(new Date(document.dataScadenza))}
                </p>
              </div>
              <span
                className={`chip ${document.days < 0 ? "chip-danger" : "chip-warning"}`}
                title={document.days < 0 ? "Scaduto" : `Scade tra ${document.days} giorni`}
              >
                {document.days < 0 ? "Scaduto" : `${document.days} gg`}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
