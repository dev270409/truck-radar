/**
 * Card compatta con una metrica operativa reale.
 */
export default function MetricCard({
  label,
  value,
  hint,
  icon,
}: {
  label: string;
  value: string;
  hint?: React.ReactNode;
  icon: React.ReactNode;
}) {
  return (
    <article className="ops-card p-4 md:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="ops-label">{label}</p>
          <p className="font-display mt-2 text-[26px] font-semibold leading-none tracking-tight tabular-nums" style={{ color: "var(--text)" }}>
            {value}
          </p>
          {hint && <div className="mt-2 text-[11px] font-medium" style={{ color: "var(--text-label)" }}>{hint}</div>}
        </div>
        <span
          className="hidden h-[34px] w-[34px] flex-shrink-0 place-items-center rounded-[10px] sm:grid"
          style={{
            background: "var(--surface-soft)",
            border: "1px solid var(--surface-border)",
            color: "var(--text-label)",
          }}
          aria-hidden="true"
        >
          {icon}
        </span>
      </div>
    </article>
  );
}
