import Link from "next/link";
import type { RevenueForecast } from "@/lib/revenue-forecast";

const eur = new Intl.NumberFormat("it-IT", {
  style: "currency",
  currency: "EUR",
  maximumFractionDigits: 0,
});

const compactEuro = (value: number) => {
  if (value >= 1000) return `€${Math.round(value / 1000)}k`;
  return `€${Math.round(value)}`;
};

const pct = (value: number) => `${value >= 0 ? "+" : ""}${value.toFixed(1).replace(".", ",")}%`;

export function RevenueForecastChart({ forecast }: { forecast: RevenueForecast }) {
  const points = forecast.points;

  if (!points.length) {
    return (
      <section className="ops-card flex h-full min-w-0 flex-col p-4 md:p-5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="font-display text-[15px] font-semibold" style={{ color: "var(--text)" }}>
              Ricavi e previsione
            </h2>
            <p className="mt-1 text-[11px]" style={{ color: "var(--text-label)" }}>
              Rendiconti importati · prossimi 3 mesi
            </p>
          </div>
          <span className="chip">Nessun dato</span>
        </div>
        <div
          className="mt-4 flex min-h-[190px] flex-1 flex-col items-center justify-center gap-2 rounded-[var(--radius-base)] px-6 text-center"
          style={{ background: "var(--surface-soft)", border: "1px dashed var(--surface-border)" }}
        >
          <p className="text-sm font-medium" style={{ color: "var(--text)" }}>
            La previsione parte dai rendiconti
          </p>
          <p className="max-w-md text-[11px] leading-5" style={{ color: "var(--text-soft)" }}>
            Importa il PDF del mese: la serie storica, l&apos;intervallo e la confidenza si aggiornano
            da soli.
          </p>
          <ol className="mt-1 grid gap-1 text-left text-[11px] leading-5" style={{ color: "var(--text-label)" }}>
            <li>1. Importa un rendiconto mensile</li>
            <li>2. Collega Geotab se vuoi i km reali</li>
            <li>3. La previsione compare in questa card</li>
          </ol>
          <div className="mt-3 grid w-full max-w-lg grid-cols-1 gap-2 text-left sm:grid-cols-3">
            {[
              { label: "Fonte", value: "Rendiconti mensili" },
              { label: "Orizzonte", value: "3 mesi" },
              { label: "Intervallo", value: "80%" },
            ].map((fact) => (
              <div
                key={fact.label}
                className="rounded-[8px] px-2.5 py-2"
                style={{ background: "var(--surface)", border: "1px solid var(--surface-border)" }}
              >
                <p className="ops-label">{fact.label}</p>
                <p className="mt-0.5 text-[11px] font-semibold" style={{ color: "var(--text)" }}>
                  {fact.value}
                </p>
              </div>
            ))}
          </div>
          <Link href="/dashboard/trips/importa" className="ops-btn ops-btn--secondary ops-btn--sm mt-2">
            Importa rendiconto
          </Link>
        </div>
      </section>
    );
  }

  const width = 760;
  const height = 240;
  const margin = { top: 18, right: 18, bottom: 30, left: 54 };
  const plotW = width - margin.left - margin.right;
  const plotH = height - margin.top - margin.bottom;
  const n = points.length;
  const step = n > 1 ? plotW / (n - 1) : 0;
  const xOf = (index: number) => margin.left + index * step;

  const values = points.flatMap((point) =>
    [point.actual, point.forecast, point.high].filter((value): value is number => value != null)
  );
  const yMax = Math.max(...values, 1) * 1.08;
  const yOf = (value: number) => margin.top + (1 - value / yMax) * plotH;

  const actualPoints = points
    .map((point, index) => ({ point, index }))
    .filter(({ point }) => point.actual != null);
  const forecastPoints = points
    .map((point, index) => ({ point, index }))
    .filter(({ point }) => point.forecast != null);

  const actualPath = actualPoints
    .map(({ point, index }, i) => `${i === 0 ? "M" : "L"} ${xOf(index)} ${yOf(point.actual ?? 0)}`)
    .join(" ");
  const forecastPath = forecastPoints
    .map(({ point, index }, i) => `${i === 0 ? "M" : "L"} ${xOf(index)} ${yOf(point.forecast ?? 0)}`)
    .join(" ");

  const lastActual = actualPoints[actualPoints.length - 1];
  const future = forecastPoints.filter(({ point }) => point.actual == null);

  const areaPath =
    actualPoints.length > 1
      ? `${actualPath} L ${xOf(actualPoints[actualPoints.length - 1].index)} ${margin.top + plotH} L ${xOf(
          actualPoints[0].index
        )} ${margin.top + plotH} Z`
      : "";

  const bandPath =
    lastActual && future.length
      ? [
          `M ${xOf(lastActual.index)} ${yOf(lastActual.point.actual ?? 0)}`,
          ...future.map(({ point, index }) => `L ${xOf(index)} ${yOf(point.high ?? point.forecast ?? 0)}`),
          ...[...future]
            .reverse()
            .map(({ point, index }) => `L ${xOf(index)} ${yOf(point.low ?? point.forecast ?? 0)}`),
          "Z",
        ].join(" ")
      : "";

  const gridValues = [0, yMax / 2, yMax];
  const labelEvery = n > 10 ? 2 : 1;

  return (
    <section className="ops-card flex h-full min-w-0 flex-col p-4 md:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-[15px] font-semibold" style={{ color: "var(--text)" }}>
            Ricavi e previsione
          </h2>
          <p className="mt-1 text-[11px]" style={{ color: "var(--text-label)" }}>
            Rendiconti importati · prossimi 3 mesi
          </p>
        </div>
        <span
          className={`chip ${
            forecast.confidence === "ALTA"
              ? "chip-success"
              : forecast.confidence === "MEDIA"
                ? "chip-warning"
                : "chip-brand"
          }`}
        >
          Confidenza {forecast.confidence.toLowerCase()}
        </span>
      </div>

      <div className="mt-4 grid grid-cols-3 gap-3">
        <div>
          <p className="ops-label">Ultimo mese</p>
          <p className="font-display mt-1 text-lg font-semibold tabular-nums" style={{ color: "var(--text)" }}>
            {eur.format(forecast.lastMonthValue ?? 0)}
          </p>
        </div>
        <div>
          <p className="ops-label">Prossimi 3 mesi</p>
          <p className="font-display mt-1 text-lg font-semibold tabular-nums" style={{ color: "var(--text)" }}>
            {forecast.next3 == null ? "—" : eur.format(forecast.next3)}
          </p>
          <p className="mt-0.5 font-mono text-[10px]" style={{ color: "var(--text-label-soft)" }}>
            {forecast.low3 == null || forecast.high3 == null
              ? ""
              : `${eur.format(forecast.low3)}–${eur.format(forecast.high3)}`}
          </p>
        </div>
        <div>
          <p className="ops-label">Trend</p>
          <p
            className="font-display mt-1 text-lg font-semibold tabular-nums"
            style={{
              color:
                forecast.trendPct == null
                  ? "var(--text-label)"
                  : forecast.trendPct >= 0
                    ? "var(--success)"
                    : "var(--danger)",
            }}
          >
            {forecast.trendPct == null ? "—" : pct(forecast.trendPct)}
          </p>
          <p className="mt-0.5 text-[10px]" style={{ color: "var(--text-label-soft)" }}>
            vs 3 mesi prima
          </p>
        </div>
      </div>

      <div className="mt-3 flex items-center gap-4 text-[10px]" style={{ color: "var(--text-label)" }}>
        <span className="flex items-center gap-1.5">
          <span className="h-[2px] w-4 rounded-full" style={{ background: "var(--brand)" }} />
          Consuntivo
        </span>
        <span className="flex items-center gap-1.5">
          <span
            className="h-[2px] w-4 rounded-full"
            style={{ background: "repeating-linear-gradient(90deg, var(--accent) 0 4px, transparent 4px 7px)" }}
          />
          Previsione
        </span>
      </div>

      <div className="mt-2 flex flex-1 items-center overflow-hidden">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full"
          role="img"
          aria-label={`Ricavi e previsione: ultimo mese ${eur.format(
            forecast.lastMonthValue ?? 0
          )}, prossimi 3 mesi ${forecast.next3 == null ? "non disponibili" : eur.format(forecast.next3)} con intervallo ${eur.format(
            forecast.low3 ?? 0
          )}–${eur.format(forecast.high3 ?? 0)}, confidenza ${forecast.confidence.toLowerCase()}.`}
        >
          {gridValues.map((value) => (
            <g key={value}>
              <line
                x1={margin.left}
                x2={width - margin.right}
                y1={yOf(value)}
                y2={yOf(value)}
                stroke="var(--chart-grid)"
                strokeWidth="1"
              />
              <text
                x={margin.left - 8}
                y={yOf(value) + 3}
                textAnchor="end"
                fontSize="9"
                fill="var(--chart-label)"
                fontFamily="var(--font-jetbrains), monospace"
              >
                {compactEuro(value)}
              </text>
            </g>
          ))}

          {bandPath && <path d={bandPath} fill="var(--accent)" opacity="0.08" />}
          {areaPath && <path d={areaPath} fill="var(--brand)" opacity="0.05" />}

          {lastActual && future.length > 0 && (
            <g>
              <line
                x1={xOf(lastActual.index)}
                x2={xOf(lastActual.index)}
                y1={margin.top}
                y2={margin.top + plotH}
                stroke="var(--surface-border)"
                strokeDasharray="3 4"
              />
              <text
                x={xOf(lastActual.index) + 5}
                y={margin.top + 9}
                fontSize="8"
                fill="var(--text-label-soft)"
                fontFamily="var(--font-jetbrains), monospace"
              >
                previsione
              </text>
            </g>
          )}

          {actualPath && (
            <path
              d={actualPath}
              fill="none"
              stroke="var(--brand)"
              strokeWidth="2.5"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          )}
          {forecastPath && (
            <path
              d={forecastPath}
              fill="none"
              stroke="var(--accent)"
              strokeWidth="2"
              strokeDasharray="5 4"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          )}

          {actualPoints.map(({ point, index }) => (
            <circle
              key={`actual-${point.month}`}
              cx={xOf(index)}
              cy={yOf(point.actual ?? 0)}
              r="2.5"
              fill="var(--brand)"
            />
          ))}
          {future.map(({ point, index }) => (
            <circle
              key={`forecast-${point.month}`}
              cx={xOf(index)}
              cy={yOf(point.forecast ?? 0)}
              r="2.5"
              fill="var(--accent)"
            />
          ))}

          {points.map((point, index) =>
            index % labelEvery === 0 ? (
              <text
                key={`label-${point.month}`}
                x={xOf(index)}
                y={height - 8}
                textAnchor="middle"
                fontSize="9"
                fill={point.actual == null ? "var(--accent)" : "var(--chart-label)"}
                fontFamily="var(--font-jetbrains), monospace"
              >
                {point.label}
              </text>
            ) : null
          )}
        </svg>
      </div>

      <p className="mt-1 text-[10px] leading-4" style={{ color: "var(--text-label-soft)" }}>
        {forecast.note}
      </p>
    </section>
  );
}
