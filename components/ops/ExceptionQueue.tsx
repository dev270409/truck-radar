import Link from "next/link";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import type { OperationsException } from "@/lib/operations-briefing";

const severityLabel: Record<OperationsException["severity"], string> = {
  CRITICA: "Critica",
  ALTA: "Alta",
  MEDIA: "Media",
  BASSA: "Bassa",
};

const severityColor: Record<OperationsException["severity"], string> = {
  CRITICA: "var(--danger)",
  ALTA: "var(--warning)",
  MEDIA: "var(--brand)",
  BASSA: "var(--text-label)",
};

export function ExceptionQueue({
  exceptions,
  total,
}: {
  exceptions: OperationsException[];
  total: number;
}) {
  return (
    <section className="ops-card min-w-0 overflow-hidden">
      <div
        className="flex items-center justify-between gap-3 border-b px-4 py-3"
        style={{ borderColor: "var(--surface-border)" }}
      >
        <div>
          <h2 className="font-display text-[15px] font-semibold" style={{ color: "var(--text)" }}>
            Eccezioni aperte
          </h2>
          <p className="mt-0.5 text-[11px]" style={{ color: "var(--text-label)" }}>
            Ordinate per impatto e tempo
          </p>
        </div>
        <span className="font-mono text-sm font-semibold tabular-nums" style={{ color: "var(--text)" }}>
          {total}
        </span>
      </div>

      {exceptions.length === 0 ? (
        <div className="flex items-center gap-2 px-4 py-6 text-sm" style={{ color: "var(--text-soft)" }}>
          <CheckCircle2 className="h-4 w-4 shrink-0" style={{ color: "var(--success)" }} />
          Nessuna eccezione aperta. La giornata è in ordine sui dati disponibili.
        </div>
      ) : (
        <ul className="divide-y" style={{ borderColor: "var(--surface-border)" }}>
          {exceptions.map((exception) => (
            <li key={exception.id}>
              <Link
                href={exception.actionHref}
                className="group flex items-start gap-3 px-4 py-3 transition-colors hover:bg-[var(--surface-soft)]"
              >
                <span
                  className="mt-1 h-2 w-2 shrink-0 rounded-full"
                  style={{ background: severityColor[exception.severity] }}
                  aria-hidden="true"
                />
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                    <span className="text-[13px] font-semibold" style={{ color: "var(--text)" }}>
                      {exception.title}
                    </span>
                    <span
                      className="font-mono text-[10px]"
                      style={{ color: severityColor[exception.severity] }}
                    >
                      {severityLabel[exception.severity]}
                    </span>
                  </span>
                  <span className="mt-0.5 block text-[11px] leading-5" style={{ color: "var(--text-soft)" }}>
                    {exception.detail}
                  </span>
                  <span
                    className="mt-1 block truncate font-mono text-[10px]"
                    style={{ color: "var(--text-label-soft)" }}
                  >
                    {exception.evidence}
                  </span>
                </span>
                <span
                  className="hidden shrink-0 items-center gap-1 pt-0.5 text-[11px] font-semibold sm:flex"
                  style={{ color: "var(--brand)" }}
                >
                  {exception.actionLabel}
                  <ArrowRight className="h-3 w-3" aria-hidden="true" />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {total > exceptions.length && (
        <p className="border-t px-4 py-2 text-[10px]" style={{ borderColor: "var(--surface-border)", color: "var(--text-label-soft)" }}>
          Altre {total - exceptions.length} eccezioni nelle sezioni collegate.
        </p>
      )}
    </section>
  );
}
