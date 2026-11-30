/**
 * Grafico a barre per dati reali, senza valori sostitutivi o gradienti.
 * Dati passati dal server (nessuna libreria esterna). Se non ci sono dati
 * mostra uno stato vuoto reale, senza inventare valori.
 */
export default function BarChart({
  title,
  subtitle,
  data,
  emptyMessage = "Nessun dato da mostrare.",
}: {
  title: string;
  subtitle?: string;
  data: { label: string; value: number }[];
  emptyMessage?: string;
}) {
  const hasData = data.length > 0 && data.some((d) => d.value > 0);
  const max = Math.max(...data.map((d) => d.value), 1);
  const maxIndex = data.findIndex((d) => d.value === max);
  return (
    <div className="ops-card p-4 md:p-5">
      <div className="mb-4">
        <h2 className="font-display text-[15px] font-semibold" style={{ color: "var(--text)" }}>
          {title}
        </h2>
        {subtitle && (
          <p className="text-[11px]" style={{ color: "var(--text-label)" }}>
            {subtitle}
          </p>
        )}
      </div>
      {!hasData ? (
        <div
          className="flex h-[150px] items-center justify-center rounded-[var(--radius-base)] text-center text-[12px]"
          style={{ background: "var(--surface-soft)", border: "1px dashed var(--glass-border)", color: "var(--text-label)" }}
        >
          {emptyMessage}
        </div>
      ) : (
        <div
          className="flex h-[150px] items-end gap-2 border-b pb-1"
          style={{ borderColor: "var(--surface-border)" }}
          role="img"
          aria-label={`Distribuzione dei mezzi per categoria: ${data.map((item) => `${item.label}, ${item.value}`).join("; ")}`}
        >
          {data.map((d, index) => {
            const isLead = index === maxIndex;
            const pct = Math.min(Math.max((d.value / (max + 1)) * 100, 6), 78);
            return (
              <div key={d.label} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
                <span
                  className="font-mono text-[10px] tabular-nums"
                  style={{ color: isLead ? "var(--text)" : "var(--text-label)" }}
                >
                  {d.value}
                </span>
                <div
                  className="mx-auto w-full max-w-[64px] rounded-t-[4px]"
                  style={{
                    height: `${pct}%`,
                    background: isLead ? "var(--brand)" : "var(--surface-border)",
                    minHeight: 4,
                  }}
                  title={`${d.label}: ${d.value}`}
                />
                <span
                  className="text-[11px] font-medium"
                  style={{ color: isLead ? "var(--text)" : "var(--text-label)" }}
                >
                  {d.label}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
