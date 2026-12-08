import type { Vehicle, VehicleDocument } from "@prisma/client";
import { db } from "./db";
import { getFleetMap, type FleetVehicleRow } from "./fleet";
import { label } from "./labels";
import { normalizeDeadlineSettings } from "./deadline-settings";
import { getRevenueForecast, type RevenueForecast } from "./revenue-forecast";

export type ExceptionSeverity = "CRITICA" | "ALTA" | "MEDIA" | "BASSA";

export interface OperationsException {
  id: string;
  severity: ExceptionSeverity;
  title: string;
  detail: string;
  evidence: string;
  actionHref: string;
  actionLabel: string;
  count: number;
  ageDays?: number;
}

export interface OperationsInsight {
  id: string;
  title: string;
  body: string;
  evidence: string;
  actionHref: string;
  actionLabel: string;
  tone: "neutral" | "warning" | "positive";
  confidence: "BASSA" | "MEDIA" | "ALTA";
}

export interface ExpiringDocument {
  id: string;
  targa: string;
  tipo: string;
  dataScadenza: string;
  days: number;
}

export interface OperationsBriefing {
  companyName: string;
  alertsEnabled: boolean;
  alertEmails: number;
  kpis: {
    todayTrips: number;
    unassigned: number;
    atRisk: number;
    missingDocs: number;
    lowMargin: number;
    avgMarginPct: number | null;
    avgMarginEuro: number | null;
    fleetAvailable: number;
    fleetTotal: number;
    expiringDocs: number;
  };
  exceptions: OperationsException[];
  insights: OperationsInsight[];
  forecast: RevenueForecast;
  fleetRows: FleetVehicleRow[];
  expiringDocs: ExpiringDocument[];
}

const eur = new Intl.NumberFormat("it-IT", {
  style: "currency",
  currency: "EUR",
  maximumFractionDigits: 0,
});

const pct = (value: number) => `${value.toFixed(1).replace(".", ",")}%`;

const dayMs = 86_400_000;
const daysAgo = (date: Date, now: Date) => Math.max(0, Math.floor((now.getTime() - date.getTime()) / dayMs));
const routeOf = (trip: { luogoRitiro: string; luogoConsegna: string }) =>
  `${trip.luogoRitiro} → ${trip.luogoConsegna}`;
const dateOf = (date: Date) => date.toLocaleDateString("it-IT", { day: "2-digit", month: "short" });

const severityRank: Record<ExceptionSeverity, number> = {
  CRITICA: 0,
  ALTA: 1,
  MEDIA: 2,
  BASSA: 3,
};

/**
 * Fotografia operativa per la control tower.
 * Le eccezioni sono classificate per impatto e tempo, come in un TMS:
 * prima ciò che blocca un viaggio o un mezzo, poi i documenti, poi il commerciale.
 */
export async function getOperationsBriefing(companyId: string): Promise<OperationsBriefing> {
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const tomorrowStart = new Date(todayStart.getTime() + dayMs);

  const [company, vehicles, kycDocs, trips, docRows, quoteRows, orderRows, forecast, fleetRows] =
    await Promise.all([
      db.company.findUnique({
        where: { id: companyId },
        select: { ragioneSociale: true, deadlineSettings: true },
      }),
      db.vehicle.findMany({
        where: { companyId },
        include: { documents: true },
      }) as Promise<Array<Vehicle & { documents: VehicleDocument[] }>>,
      db.kycDocument.findMany({ where: { companyId }, select: { status: true } }),
      db.trip.findMany({
        where: { companyId },
        select: {
          id: true,
          luogoRitiro: true,
          luogoConsegna: true,
          dataRitiro: true,
          dataConsegna: true,
          status: true,
          prezzo: true,
          costo: true,
          cliente: true,
          vehicleId: true,
          driverId: true,
        },
      }),
      db
        .$queryRawUnsafe(
          `SELECT "tripId", COUNT(*)::int AS count
           FROM "TripDocument"
           WHERE "companyId" = $1
           GROUP BY "tripId"`,
          companyId
        )
        .catch(() => []) as Promise<Array<{ tripId: string; count: number }>>,
      db
        .$queryRawUnsafe(
          `SELECT COUNT(*)::int AS n FROM "Quote" WHERE "companyId" = $1 AND status IN ('BOZZA','INVIATO')`,
          companyId
        )
        .catch(() => [{ n: 0 }]) as Promise<Array<{ n: number }>>,
      db
        .$queryRawUnsafe(
          `SELECT COUNT(*)::int AS n FROM "CustomerOrder" WHERE "companyId" = $1 AND status = 'RICEVUTO'`,
          companyId
        )
        .catch(() => [{ n: 0 }]) as Promise<Array<{ n: number }>>,
      getRevenueForecast(companyId),
      getFleetMap(companyId).catch(() => []),
    ]);

  const docsByTrip = new Map(docRows.map((row) => [row.tripId, Number(row.count ?? 0)]));
  const pendingQuotes = Number(quoteRows[0]?.n ?? 0);
  const pendingOrders = Number(orderRows[0]?.n ?? 0);
  const settings = normalizeDeadlineSettings(company?.deadlineSettings);

  const activeStatuses = new Set(["ASSEGNATO", "IN_CORSO", "SUBAPPALTATO"]);
  const closedStatuses = new Set(["COMPLETATO", "ANNULLATO"]);

  const todayTrips = trips.filter(
    (trip) =>
      (trip.dataRitiro >= todayStart && trip.dataRitiro < tomorrowStart) ||
      activeStatuses.has(trip.status)
  ).length;

  const unassignedTrips = trips.filter((trip) => trip.status === "DA_ASSEGNARE");
  const lateDeliveries = trips
    .filter((trip) => !closedStatuses.has(trip.status) && trip.dataConsegna < now)
    .sort((a, b) => a.dataConsegna.getTime() - b.dataConsegna.getTime());
  const latePickups = trips
    .filter(
      (trip) =>
        (trip.status === "DA_ASSEGNARE" || trip.status === "ASSEGNATO") &&
        trip.dataRitiro < now
    )
    .sort((a, b) => a.dataRitiro.getTime() - b.dataRitiro.getTime());

  const atRiskIds = new Set<string>([
    ...lateDeliveries.map((trip) => trip.id),
    ...latePickups.map((trip) => trip.id),
  ]);

  const completedTrips = trips.filter((trip) => trip.status === "COMPLETATO");
  const missingDocsTrips = completedTrips
    .filter((trip) => (docsByTrip.get(trip.id) ?? 0) === 0)
    .sort((a, b) => b.dataConsegna.getTime() - a.dataConsegna.getTime());

  const pricedTrips = trips.filter(
    (trip) => trip.prezzo != null && trip.costo != null && Number(trip.prezzo) > 0
  );
  const lowMarginTrips = pricedTrips
    .map((trip) => {
      const prezzo = Number(trip.prezzo);
      const costo = Number(trip.costo);
      return {
        trip,
        margin: prezzo - costo,
        marginPct: ((prezzo - costo) / prezzo) * 100,
      };
    })
    .filter((row) => row.marginPct < 10)
    .sort((a, b) => a.marginPct - b.marginPct);

  const totalRevenue = pricedTrips.reduce((sum, trip) => sum + Number(trip.prezzo ?? 0), 0);
  const totalMargin = pricedTrips.reduce(
    (sum, trip) => sum + Number(trip.prezzo ?? 0) - Number(trip.costo ?? 0),
    0
  );
  const avgMarginPct = totalRevenue > 0 ? (totalMargin / totalRevenue) * 100 : null;
  const avgMarginEuro = pricedTrips.length > 0 ? totalMargin / pricedTrips.length : null;

  const expiringDocs: ExpiringDocument[] = vehicles
    .flatMap((vehicle) =>
      (vehicle.documents ?? []).map((document) => ({
        id: document.id,
        targa: vehicle.targa,
        tipo: label(document.tipo),
        dataScadenza: document.dataScadenza.toISOString(),
        days: Math.ceil((document.dataScadenza.getTime() - now.getTime()) / dayMs),
      }))
    )
    .filter((document) => document.days <= 30)
    .sort((a, b) => a.days - b.days);

  const expiredDocs = expiringDocs.filter((document) => document.days < 0);
  const upcomingDocs = expiringDocs.filter((document) => document.days >= 0);
  const kycRejected = kycDocs.filter((document) => document.status === "RIFIUTATO").length;
  const fleetAvailable = vehicles.filter((vehicle) => vehicle.status === "DISPONIBILE").length;

  const exceptions: OperationsException[] = [];

  if (lateDeliveries.length > 0) {
    const oldest = lateDeliveries[0];
    exceptions.push({
      id: "late-deliveries",
      severity: "CRITICA",
      title: `${lateDeliveries.length} consegn${lateDeliveries.length === 1 ? "a" : "e"} oltre la data`,
      detail: "La consegna è scaduta e il viaggio non risulta completato.",
      evidence: `${routeOf(oldest)} · ${dateOf(oldest.dataConsegna)} · ${daysAgo(oldest.dataConsegna, now)} giorni`,
      actionHref: "/dashboard/trips?scope=late",
      actionLabel: "Apri i ritardi",
      count: lateDeliveries.length,
      ageDays: daysAgo(oldest.dataConsegna, now),
    });
  }

  if (latePickups.length > 0) {
    const oldest = latePickups[0];
    exceptions.push({
      id: "late-pickups",
      severity: "ALTA",
      title: `${latePickups.length} ritir${latePickups.length === 1 ? "o" : "i"} oltre l'orario`,
      detail: "Il mezzo non è ancora partito o il ritiro non è stato confermato.",
      evidence: `${routeOf(oldest)} · ${dateOf(oldest.dataRitiro)} · ${daysAgo(oldest.dataRitiro, now)} giorni`,
      actionHref: "/dashboard/trips?scope=late",
      actionLabel: "Apri i ritiri",
      count: latePickups.length,
      ageDays: daysAgo(oldest.dataRitiro, now),
    });
  }

  if (unassignedTrips.length > 0) {
    const dueToday = unassignedTrips.filter((trip) => trip.dataRitiro < tomorrowStart).length;
    exceptions.push({
      id: "unassigned-trips",
      severity: dueToday > 0 ? "ALTA" : "MEDIA",
      title: `${unassignedTrips.length} viagg${unassignedTrips.length === 1 ? "io" : "i"} da assegnare`,
      detail:
        dueToday > 0
          ? `${dueToday} part${dueToday === 1 ? "e" : "ono"} entro oggi e non ha${dueToday === 1 ? "" : "nno"} mezzo o autista.`
          : "Assegna mezzo e autista per mettere in movimento la giornata.",
      evidence: `${unassignedTrips.length} senza assegnazione · ${dueToday} entro oggi`,
      actionHref: "/dashboard/trips?scope=unassigned",
      actionLabel: "Assegna ora",
      count: unassignedTrips.length,
    });
  }

  if (missingDocsTrips.length > 0) {
    const latest = missingDocsTrips[0];
    exceptions.push({
      id: "missing-docs",
      severity: "MEDIA",
      title: `${missingDocsTrips.length} viagg${missingDocsTrips.length === 1 ? "io" : "i"} senza DDT/POD`,
      detail: "Il viaggio è completato ma non ha un documento di trasporto allegato.",
      evidence: `${routeOf(latest)} · ${dateOf(latest.dataConsegna)}`,
      actionHref: "/dashboard/trips?scope=missing-docs",
      actionLabel: "Controlla i documenti",
      count: missingDocsTrips.length,
    });
  }

  if (expiredDocs.length > 0) {
    const oldest = expiredDocs[0];
    exceptions.push({
      id: "expired-docs",
      severity: "CRITICA",
      title: `${expiredDocs.length} document${expiredDocs.length === 1 ? "o" : "i"} del mezzo scadut${expiredDocs.length === 1 ? "o" : "i"}`,
      detail: "Il mezzo non è in regola finché il documento non viene rinnovato.",
      evidence: `${oldest.targa} · ${oldest.tipo} · ${dateOf(new Date(oldest.dataScadenza))}`,
      actionHref: "/dashboard/scadenze",
      actionLabel: "Apri scadenze",
      count: expiredDocs.length,
      ageDays: Math.abs(oldest.days),
    });
  } else if (upcomingDocs.length > 0) {
    exceptions.push({
      id: "upcoming-docs",
      severity: "MEDIA",
      title: `${upcomingDocs.length} document${upcomingDocs.length === 1 ? "o" : "i"} in scadenza`,
      detail: "Ci sono documenti che scadono entro 30 giorni.",
      evidence: `${upcomingDocs[0].targa} · ${upcomingDocs[0].tipo} · tra ${upcomingDocs[0].days} giorni`,
      actionHref: "/dashboard/scadenze",
      actionLabel: "Vedi le scadenze",
      count: upcomingDocs.length,
      ageDays: upcomingDocs[0].days,
    });
  }

  if (kycRejected > 0) {
    exceptions.push({
      id: "kyc-rejected",
      severity: "ALTA",
      title: `${kycRejected} document${kycRejected === 1 ? "o" : "i"} KYC da correggere`,
      detail: "La verifica aziendale ha documenti rifiutati o da integrare.",
      evidence: "Verifica aziendale · KYC",
      actionHref: "/dashboard/kyc",
      actionLabel: "Rivedi KYC",
      count: kycRejected,
    });
  }

  if (lowMarginTrips.length > 0) {
    const worst = lowMarginTrips[0];
    exceptions.push({
      id: "low-margin",
      severity: "MEDIA",
      title: `${lowMarginTrips.length} viagg${lowMarginTrips.length === 1 ? "io" : "i"} sotto il 10% di margine`,
      detail: "Il prezzo del viaggio è troppo vicino al costo registrato.",
      evidence: `${routeOf(worst.trip)} · ${pct(worst.marginPct)} · ${eur.format(worst.margin)}`,
      actionHref: "/dashboard/trips?scope=margin",
      actionLabel: "Analizza i margini",
      count: lowMarginTrips.length,
    });
  }

  if (pendingOrders > 0) {
    exceptions.push({
      id: "pending-orders",
      severity: "MEDIA",
      title: `${pendingOrders} ordin${pendingOrders === 1 ? "e" : "i"} da confermare`,
      detail: "Gli ordini del portale cliente aspettano una conferma.",
      evidence: "Portale ordini · stato RICEVUTO",
      actionHref: "/dashboard/ordini",
      actionLabel: "Apri ordini",
      count: pendingOrders,
    });
  }

  if (pendingQuotes > 0) {
    exceptions.push({
      id: "pending-quotes",
      severity: "BASSA",
      title: `${pendingQuotes} preventiv${pendingQuotes === 1 ? "o" : "i"} da inviare`,
      detail: "Ci sono preventivi in bozza o inviati senza risposta.",
      evidence: "Preventivi · stato BOZZA/INVIATO",
      actionHref: "/dashboard/preventivi",
      actionLabel: "Apri preventivi",
      count: pendingQuotes,
    });
  }

  if (settings.alertsEnabled && settings.alertEmails.length === 0) {
    exceptions.push({
      id: "alerts-missing",
      severity: "MEDIA",
      title: "Avvisi di scadenza non configurati",
      detail: "Nessuna email riceve i promemoria: le scadenze possono passare inosservate.",
      evidence: "Impostazioni scadenze · 0 destinatari",
      actionHref: "/dashboard/scadenze",
      actionLabel: "Configura avvisi",
      count: 1,
    });
  }

  exceptions.sort(
    (a, b) =>
      severityRank[a.severity] - severityRank[b.severity] ||
      (b.ageDays ?? 0) - (a.ageDays ?? 0) ||
      b.count - a.count
  );

  const fleetLabel = `Mezzi disponibili: ${fleetAvailable} su ${vehicles.length}.`;

  const insights: OperationsInsight[] = [];

  if (forecast.actualMonths > 0 && forecast.next3 != null) {
    const trend =
      forecast.trendPct == null
        ? "Trend non ancora confrontabile."
        : `Trend ${forecast.trendPct >= 0 ? "+" : ""}${forecast.trendPct.toFixed(1).replace(".", ",")}% rispetto ai 3 mesi precedenti.`;
    insights.push({
      id: "forecast",
      title: "Previsione ricavi",
      body: `I prossimi 3 mesi valgono ${eur.format(forecast.next3)} (intervallo ${eur.format(
        forecast.low3 ?? 0
      )}–${eur.format(forecast.high3 ?? 0)}). ${trend}`,
      evidence: `Ultimo mese ${eur.format(forecast.lastMonthValue ?? 0)} · media ${eur.format(
        forecast.avgMonthly
      )}/mese · ${forecast.actualMonths} mesi coperti`,
      actionHref: "/dashboard/trips/importa",
      actionLabel: "Importa rendiconto",
      tone: "neutral",
      confidence: forecast.confidence,
    });
  }

  insights.push({
    id: "operations",
    title: "Operatività di oggi",
    body: `${todayTrips} viaggi in carico, ${unassignedTrips.length} ancora da assegnare. ${atRiskIds.size} viaggi aperti hanno superato la data prevista. ${fleetLabel}.`,
    evidence: `${missingDocsTrips.length} viaggi senza DDT/POD · ${expiringDocs.length} documenti in scadenza`,
    actionHref: "/dashboard/trips",
    actionLabel: "Apri i viaggi",
    tone: atRiskIds.size > 0 ? "warning" : "positive",
    confidence: "ALTA",
  });

  if (lowMarginTrips.length > 0 && avgMarginPct != null) {
    insights.push({
      id: "margin",
      title: "Margine sotto controllo",
      body: `Il margine medio è ${pct(avgMarginPct)}. ${lowMarginTrips.length} viaggi sono sotto il 10%: il più basso è ${pct(
        lowMarginTrips[0].marginPct
      )}.`,
      evidence: `Margine medio ${eur.format(avgMarginEuro ?? 0)} per viaggio · ${pricedTrips.length} viaggi con prezzo e costo`,
      actionHref: "/dashboard/trips?scope=margin",
      actionLabel: "Analizza i margini",
      tone: "warning",
      confidence: pricedTrips.length >= 5 ? "ALTA" : "MEDIA",
    });
  } else if (missingDocsTrips.length > 0) {
    insights.push({
      id: "documents",
      title: "Documenti da chiudere",
      body: `Mancano ${missingDocsTrips.length} DDT/POD su viaggi completati. Senza documento il viaggio non è pronto per la fatturazione.`,
      evidence: `Ultimo viaggio: ${routeOf(missingDocsTrips[0])} · ${dateOf(missingDocsTrips[0].dataConsegna)}`,
      actionHref: "/dashboard/trips?scope=missing-docs",
      actionLabel: "Controlla i documenti",
      tone: "warning",
      confidence: "ALTA",
    });
  } else {
    insights.push({
      id: "clean",
      title: "Margini e documenti in ordine",
      body: "Margini e documenti non mostrano eccezioni sui dati disponibili.",
      evidence: `${pricedTrips.length} viaggi analizzati · ${completedTrips.length} completati`,
      actionHref: "/dashboard/trips",
      actionLabel: "Apri i viaggi",
      tone: "positive",
      confidence: "MEDIA",
    });
  }

  return {
    companyName: company?.ragioneSociale ?? "La tua azienda",
    alertsEnabled: settings.alertsEnabled,
    alertEmails: settings.alertEmails.length,
    kpis: {
      todayTrips,
      unassigned: unassignedTrips.length,
      atRisk: atRiskIds.size,
      missingDocs: missingDocsTrips.length,
      lowMargin: lowMarginTrips.length,
      avgMarginPct: avgMarginPct == null ? null : Math.round(avgMarginPct * 10) / 10,
      avgMarginEuro: avgMarginEuro == null ? null : Math.round(avgMarginEuro),
      fleetAvailable,
      fleetTotal: vehicles.length,
      expiringDocs: expiringDocs.length,
    },
    exceptions,
    insights,
    forecast,
    fleetRows,
    expiringDocs: expiringDocs.slice(0, 6),
  };
}
