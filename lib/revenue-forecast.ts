import { db } from "./db";

export interface RevenueForecastPoint {
  month: string;
  date: string;
  label: string;
  actual: number | null;
  forecast: number | null;
  low: number | null;
  high: number | null;
}

export interface RevenueForecast {
  points: RevenueForecastPoint[];
  actualMonths: number;
  lastMonth: string | null;
  lastMonthValue: number | null;
  avgMonthly: number;
  projected12m: number;
  nextMonth: number | null;
  next3: number | null;
  low3: number | null;
  high3: number | null;
  trendPct: number | null;
  confidence: "BASSA" | "MEDIA" | "ALTA";
  note: string;
}

const round2 = (value: number) => Math.round(value * 100) / 100;

function monthLabel(month: string) {
  const date = new Date(`${month}-01T00:00:00Z`);
  const label = date.toLocaleDateString("it-IT", { month: "short", timeZone: "UTC" });
  return label.charAt(0).toUpperCase() + label.slice(1);
}

function addMonths(month: string, offset: number) {
  const [year, m] = month.split("-").map(Number);
  const date = new Date(Date.UTC(year, m - 1 + offset, 1));
  return date.toISOString().slice(0, 7);
}

function emptyForecast(): RevenueForecast {
  return {
    points: [],
    actualMonths: 0,
    lastMonth: null,
    lastMonthValue: null,
    avgMonthly: 0,
    projected12m: 0,
    nextMonth: null,
    next3: null,
    low3: null,
    high3: null,
    trendPct: null,
    confidence: "BASSA",
    note: "Importa almeno un rendiconto per attivare la previsione.",
  };
}

/**
 * Previsione deterministica sui rendiconti importati.
 * - serie mensile reale;
 * - regressione lineare sugli ultimi 6 mesi disponibili;
 * - intervallo 80% basato sui residui;
 * - confidenza in base a mesi e variabilità.
 * Non inventa mesi mancanti: la copertura è dichiarata.
 */
export async function getRevenueForecast(companyId: string): Promise<RevenueForecast> {
  let rows: Array<{ month: string; total: number }> = [];
  try {
    rows = (await db.$queryRawUnsafe(
      `SELECT to_char(date_trunc('month', l.date), 'YYYY-MM') AS month,
              SUM(l.amount)::float8 AS total
       FROM "TripStatementLine" l
       WHERE l."companyId" = $1
       GROUP BY 1
       ORDER BY 1`,
      companyId
    )) as Array<{ month: string; total: number }>;
  } catch {
    return emptyForecast();
  }

  if (!rows.length) return emptyForecast();

  const actualMonths = rows.length;
  const totalImported = rows.reduce((sum, row) => sum + Number(row.total ?? 0), 0);
  const avgMonthly = round2(totalImported / actualMonths);
  const last = rows[rows.length - 1];
  const lastMonthValue = round2(Number(last.total ?? 0));

  const recent = rows.slice(-6).map((row) => Number(row.total ?? 0));
  const n = recent.length;
  const mean = recent.reduce((sum, value) => sum + value, 0) / n;

  let slope = 0;
  let intercept = mean;
  if (n >= 2) {
    const meanX = (n - 1) / 2;
    const numerator = recent.reduce((sum, value, index) => sum + (index - meanX) * (value - mean), 0);
    const denominator = recent.reduce((sum, _value, index) => sum + (index - meanX) ** 2, 0);
    slope = denominator > 0 ? numerator / denominator : 0;
    intercept = mean - slope * meanX;
  }

  const predict = (x: number) => Math.max(0, intercept + slope * x);
  const residuals = recent.map((value, index) => value - predict(index));
  const residualStd =
    n > 2
      ? Math.sqrt(residuals.reduce((sum, value) => sum + value ** 2, 0) / (n - 2))
      : Math.abs((recent[n - 1] ?? 0) - mean);

  const forecasts = [n, n + 1, n + 2].map((x) => round2(predict(x)));
  const halfWidths = forecasts.map((value) =>
    round2(Math.max(residualStd * 1.28, value * 0.08, n < 3 ? value * 0.25 : 0))
  );
  const lows = forecasts.map((value, index) => round2(Math.max(0, value - halfWidths[index])));
  const highs = forecasts.map((value, index) => round2(value + halfWidths[index]));

  const nextMonth = forecasts[0];
  const next3 = round2(forecasts.reduce((sum, value) => sum + value, 0));
  const low3 = round2(lows.reduce((sum, value) => sum + value, 0));
  const high3 = round2(highs.reduce((sum, value) => sum + value, 0));

  let trendPct: number | null = null;
  if (rows.length >= 6) {
    const last3 = rows.slice(-3).reduce((sum, row) => sum + Number(row.total ?? 0), 0) / 3;
    const previous3 = rows.slice(-6, -3).reduce((sum, row) => sum + Number(row.total ?? 0), 0) / 3;
    if (previous3 > 0) trendPct = round2(((last3 - previous3) / previous3) * 100);
  }

  const confidence: RevenueForecast["confidence"] =
    n >= 6 && mean > 0 && residualStd / mean < 0.2
      ? "ALTA"
      : n >= 3
        ? "MEDIA"
        : "BASSA";

  const actualPoints: RevenueForecastPoint[] = rows.slice(-12).map((row, index, list) => {
    const isLast = index === list.length - 1;
    return {
      month: row.month,
      date: `${row.month}-01`,
      label: monthLabel(row.month),
      actual: round2(Number(row.total ?? 0)),
      forecast: isLast ? round2(Number(row.total ?? 0)) : null,
      low: null,
      high: null,
    };
  });

  const forecastPoints: RevenueForecastPoint[] = forecasts.map((value, index) => {
    const month = addMonths(last.month, index + 1);
    return {
      month,
      date: `${month}-01`,
      label: monthLabel(month),
      actual: null,
      forecast: value,
      low: lows[index],
      high: highs[index],
    };
  });

  return {
    points: [...actualPoints, ...forecastPoints],
    actualMonths,
    lastMonth: last.month,
    lastMonthValue,
    avgMonthly,
    projected12m: round2(avgMonthly * 12),
    nextMonth,
    next3,
    low3,
    high3,
    trendPct,
    confidence,
    note:
      n >= 3
        ? `Regressione lineare sugli ultimi ${n} mesi disponibili, intervallo 80%. Copertura: ${actualMonths} mes${actualMonths === 1 ? "e" : "i"} di rendiconti.`
        : `Con ${actualMonths} mes${actualMonths === 1 ? "e" : "i"} di rendiconti la stima è prudente: intervallo ampio e confidenza bassa.`,
  };
}
