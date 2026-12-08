"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Route,
  Plus,
  Loader2,
  MapPin,
  ArrowRight,
  Euro,
  Truck,
  User,
  Pencil,
  Copy,
  FileUp,
  UserPlus,
  X,
  Search,
} from "lucide-react";
import { label } from "@/lib/labels";
import TripSubnav from "@/components/TripSubnav";
import EmptyState from "@/components/ops/EmptyState";
import HoldButton from "@/components/kokonutui/hold-button";

interface Driver {
  id: string;
  nome: string;
  cognome: string;
  role: string;
}

interface Vehicle {
  id: string;
  targa: string;
  categoria: string;
}

interface CustomerLite {
  id: string;
  name: string;
  city: string | null;
  province: string | null;
}

interface Trip {
  id: string;
  luogoRitiro: string;
  luogoConsegna: string;
  dataRitiro: string;
  dataConsegna: string;
  tipoMerce: string;
  pesoKg: number;
  volumeM3: number;
  cliente?: string | null;
  prezzo?: number | null;
  costo?: number | null;
  status: string;
  vehicle?: { id: string; targa: string } | null;
  driver?: { id: string; nome: string; cognome: string } | null;
  documentCount?: number;
}

type TripFilter = "TUTTI" | "DA_ASSEGNARE" | "ATTIVI" | "COMPLETATO";
type TripScope = "TUTTI" | "OGGI" | "RITARDI" | "DOC_MANCANTI" | "MARGINE";

function localDateTime(date: Date) {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

const statusStyles: Record<string, string> = {
  DA_ASSEGNARE: "bg-[var(--surface-soft)] text-[var(--text-soft)] border border-[var(--surface-border)]",
  ASSEGNATO: "bg-[var(--surface-soft)] text-[var(--brand)] border border-[var(--surface-border)]",
  IN_CORSO: "bg-amber-950 text-amber-300 border border-amber-800/60",
  COMPLETATO: "bg-emerald-950 text-emerald-300 border border-emerald-800/60",
  ANNULLATO: "bg-red-950 text-red-300 border border-red-800/60",
  SUBAPPALTATO: "bg-[var(--surface-soft)] text-[var(--info)] border border-[var(--surface-border)]",
};

export default function TripsPage() {
  const [trips, setTrips] = useState<Trip[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [customers, setCustomers] = useState<CustomerLite[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [statusFilter, setStatusFilter] = useState<TripFilter>("TUTTI");
  const [scope, setScope] = useState<TripScope>("TUTTI");
  const [searchQuery, setSearchQuery] = useState("");

  const [luogoRitiro, setLuogoRitiro] = useState("");
  const [luogoConsegna, setLuogoConsegna] = useState("");
  const [dataRitiro, setDataRitiro] = useState("");
  const [dataConsegna, setDataConsegna] = useState("");
  const [tipoMerce, setTipoMerce] = useState("");
  const [pesoKg, setPesoKg] = useState("0");
  const [volumeM3, setVolumeM3] = useState("0");
  const [cliente, setCliente] = useState("");
  const [customerId, setCustomerId] = useState("");
  const [prezzo, setPrezzo] = useState("");
  const [costo, setCosto] = useState("");
  const [vehicleId, setVehicleId] = useState("");
  const [driverId, setDriverId] = useState("");

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [forecast, setForecast] = useState<{
    monthsUsed: number;
    projected12m: number;
    confidence: string;
  } | null>(null);
  const [assignTrip, setAssignTrip] = useState<Trip | null>(null);
  const [assignDriverId, setAssignDriverId] = useState("");
  const [assignVehicleId, setAssignVehicleId] = useState("");
  const [assignSaving, setAssignSaving] = useState(false);
  const [assignError, setAssignError] = useState("");
  const [suggestions, setSuggestions] = useState<{
    vehicles: Array<{ id: string; targa: string; categoria: string; score: number; reasons: string[] }>;
    drivers: Array<{ id: string; nome: string; score: number; reasons: string[] }>;
    note?: string;
  } | null>(null);
  const [suggestionsLoading, setSuggestionsLoading] = useState(false);

  const fetchTrips = async () => {
    try {
      const res = await fetch("/api/trips");
      const data = await res.json();
      if (data.trips) setTrips(data.trips);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchOptions = async () => {
    try {
      const [resV, resU, resC] = await Promise.all([
        fetch("/api/vehicles"),
        fetch("/api/users"),
        fetch("/api/customers?type=CLIENTE"),
      ]);
      const dataV = await resV.json();
      const dataU = await resU.json();
      const dataC = await resC.json();
      if (dataV.vehicles) setVehicles(dataV.vehicles);
      if (dataU.users) {
        setDrivers(dataU.users.filter((u: Driver) => u.role === "AUTISTA"));
      }
      if (resC.ok && Array.isArray(dataC.items)) {
        setCustomers(
          dataC.items.map((item: CustomerLite) => ({
            id: item.id,
            name: item.name,
            city: item.city,
            province: item.province,
          }))
        );
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchForecast = async () => {
    try {
      const res = await fetch("/api/trips/import");
      const data = await res.json();
      if (res.ok && data.forecast) {
        setForecast({
          monthsUsed: data.forecast.monthsUsed,
          projected12m: data.forecast.projected12m,
          confidence: data.forecast.confidence,
        });
      }
    } catch {
      /* la stima è un extra */
    }
  };

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void fetchTrips();
      void fetchOptions();
      void fetchForecast();
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const params = new URLSearchParams(window.location.search);
      const fromQuery = params.get("scope");
      if (fromQuery === "late") {
        setScope("RITARDI");
        return;
      }
      if (fromQuery === "missing-docs") {
        setScope("DOC_MANCANTI");
        return;
      }
      if (fromQuery === "margin") {
        setScope("MARGINE");
        return;
      }
      if (fromQuery === "unassigned") {
        setStatusFilter("DA_ASSEGNARE");
        return;
      }
      try {
        const saved = JSON.parse(localStorage.getItem("trips-view") ?? "null") as {
          scope?: TripScope;
          status?: TripFilter;
        } | null;
        if (saved?.scope) setScope(saved.scope);
        if (saved?.status) setStatusFilter(saved.status);
      } catch {
        /* preferenze non disponibili */
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem("trips-view", JSON.stringify({ scope, status: statusFilter }));
    } catch {
      /* preferenze non disponibili */
    }
  }, [scope, statusFilter]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");

    try {
      const res = await fetch("/api/trips", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          luogoRitiro,
          luogoConsegna,
          dataRitiro: new Date(dataRitiro).toISOString(),
          dataConsegna: new Date(dataConsegna).toISOString(),
          tipoMerce,
          pesoKg,
          volumeM3,
          cliente,
          prezzo: prezzo || null,
          costo: costo || null,
          vehicleId: vehicleId || null,
          driverId: driverId || null,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Errore nella creazione del viaggio");

      setLuogoRitiro("");
      setLuogoConsegna("");
      setDataRitiro("");
      setDataConsegna("");
      setTipoMerce("");
      setPesoKg("0");
      setVolumeM3("0");
      setCliente("");
      setCustomerId("");
      setPrezzo("");
      setCosto("");
      setVehicleId("");
      setDriverId("");
      setShowAddModal(false);
      fetchTrips();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setSaving(false);
    }
  };

  const openAddModal = () => {
    const start = new Date();
    start.setMinutes(0, 0, 0);
    start.setHours(start.getHours() + 1);
    const end = new Date(start.getTime() + 86_400_000);
    setDataRitiro(localDateTime(start));
    setDataConsegna(localDateTime(end));
    setShowAddModal(true);
  };

  const selectCustomer = (id: string) => {
    setCustomerId(id);
    const customer = customers.find((item) => item.id === id);
    if (customer) setCliente(customer.name);
  };

  const duplicateTrip = (trip: Trip) => {
    const pickup = new Date(trip.dataRitiro);
    const delivery = new Date(trip.dataConsegna);
    pickup.setDate(pickup.getDate() + 1);
    delivery.setDate(delivery.getDate() + 1);
    setLuogoRitiro(trip.luogoRitiro);
    setLuogoConsegna(trip.luogoConsegna);
    setDataRitiro(localDateTime(pickup));
    setDataConsegna(localDateTime(delivery));
    setTipoMerce(trip.tipoMerce);
    setPesoKg(String(trip.pesoKg ?? 0));
    setVolumeM3(String(trip.volumeM3 ?? 0));
    setCliente(trip.cliente ?? "");
    setCustomerId("");
    setPrezzo(trip.prezzo != null ? String(trip.prezzo) : "");
    setCosto(trip.costo != null ? String(trip.costo) : "");
    setVehicleId(trip.vehicle?.id ?? "");
    setDriverId(trip.driver?.id ?? "");
    setError("");
    setShowAddModal(true);
  };

  const openAssign = async (trip: Trip) => {
    setAssignTrip(trip);
    setAssignDriverId(trip.driver?.id ?? "");
    setAssignVehicleId(trip.vehicle?.id ?? "");
    setAssignError("");
    setSuggestions(null);
    setSuggestionsLoading(true);
    try {
      const res = await fetch(`/api/trips/${trip.id}/recommendations`);
      const data = await res.json();
      if (res.ok) setSuggestions(data);
    } catch {
      /* i consigli sono un extra: il form resta utilizzabile */
    } finally {
      setSuggestionsLoading(false);
    }
  };

  const saveAssign = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!assignTrip) return;
    if (!assignDriverId) {
      setAssignError("Seleziona un autista.");
      return;
    }
    setAssignSaving(true);
    setAssignError("");
    try {
      const isPast = new Date(assignTrip.dataRitiro).getTime() < Date.now();
      const status = isPast ? "COMPLETATO" : assignVehicleId ? "ASSEGNATO" : "DA_ASSEGNARE";
      const res = await fetch(`/api/trips/${assignTrip.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          driverId: assignDriverId,
          vehicleId: assignVehicleId,
          status,
          eventNote: "Assegnazione rapida dalla lista viaggi",
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Errore nell'assegnazione.");
      setAssignTrip(null);
      await fetchTrips();
    } catch (err) {
      setAssignError(err instanceof Error ? err.message : String(err));
    } finally {
      setAssignSaving(false);
    }
  };

  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const tomorrowStart = new Date(todayStart.getTime() + 86_400_000);

  const isLateTrip = (trip: Trip) => {
    if (trip.status === "COMPLETATO" || trip.status === "ANNULLATO") return false;
    if (new Date(trip.dataConsegna) < now) return true;
    return (
      (trip.status === "DA_ASSEGNARE" || trip.status === "ASSEGNATO") &&
      new Date(trip.dataRitiro) < now
    );
  };
  const isMissingDocs = (trip: Trip) =>
    trip.status === "COMPLETATO" && (trip.documentCount ?? 0) === 0;
  const isLowMargin = (trip: Trip) => {
    if (trip.prezzo == null || trip.costo == null || Number(trip.prezzo) <= 0) return false;
    return ((Number(trip.prezzo) - Number(trip.costo)) / Number(trip.prezzo)) * 100 < 10;
  };
  const isTodayTrip = (trip: Trip) =>
    (new Date(trip.dataRitiro) >= todayStart && new Date(trip.dataRitiro) < tomorrowStart) ||
    trip.status === "ASSEGNATO" ||
    trip.status === "IN_CORSO" ||
    trip.status === "SUBAPPALTATO";

  const tripCounts = trips.reduce(
    (counts, trip) => {
      counts.all += 1;
      if (trip.status === "DA_ASSEGNARE") counts.unassigned += 1;
      if (trip.status === "ASSEGNATO" || trip.status === "IN_CORSO" || trip.status === "SUBAPPALTATO") counts.active += 1;
      if (trip.status === "COMPLETATO") counts.completed += 1;
      return counts;
    },
    { all: 0, unassigned: 0, active: 0, completed: 0 }
  );

  const scopeCounts = {
    today: trips.filter(isTodayTrip).length,
    late: trips.filter(isLateTrip).length,
    missingDocs: trips.filter(isMissingDocs).length,
    lowMargin: trips.filter(isLowMargin).length,
  };

  const scopeOptions: Array<{ value: TripScope; label: string; count: number }> = [
    { value: "TUTTI", label: "Tutti", count: tripCounts.all },
    { value: "OGGI", label: "In carico", count: scopeCounts.today },
    { value: "RITARDI", label: "In ritardo", count: scopeCounts.late },
    { value: "DOC_MANCANTI", label: "DDT/POD", count: scopeCounts.missingDocs },
    { value: "MARGINE", label: "Margine basso", count: scopeCounts.lowMargin },
  ];

  const filterOptions: Array<{ value: TripFilter; label: string; count: number }> = [
    { value: "TUTTI", label: "Tutti", count: tripCounts.all },
    { value: "DA_ASSEGNARE", label: "Da assegnare", count: tripCounts.unassigned },
    { value: "ATTIVI", label: "Attivi", count: tripCounts.active },
    { value: "COMPLETATO", label: "Completati", count: tripCounts.completed },
  ];

  const normalizedSearch = searchQuery.trim().toLocaleLowerCase("it-IT");
  const filteredTrips = trips.filter((trip) => {
    const matchesScope =
      scope === "TUTTI" ||
      (scope === "OGGI" && isTodayTrip(trip)) ||
      (scope === "RITARDI" && isLateTrip(trip)) ||
      (scope === "DOC_MANCANTI" && isMissingDocs(trip)) ||
      (scope === "MARGINE" && isLowMargin(trip));
    if (!matchesScope) return false;

    const matchesStatus =
      statusFilter === "TUTTI" ||
      (statusFilter === "ATTIVI"
        ? trip.status === "ASSEGNATO" || trip.status === "IN_CORSO" || trip.status === "SUBAPPALTATO"
        : trip.status === statusFilter);
    if (!matchesStatus) return false;
    if (!normalizedSearch) return true;

    const searchable = [
      trip.luogoRitiro,
      trip.luogoConsegna,
      trip.cliente ?? "",
      trip.vehicle?.targa ?? "",
      trip.driver ? `${trip.driver.nome} ${trip.driver.cognome}` : "",
    ]
      .join(" ")
      .toLocaleLowerCase("it-IT");

    return searchable.includes(normalizedSearch);
  });

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-[var(--text)] flex items-center">
            <Route className="w-6 h-6 mr-2.5 text-blue-400" /> Viaggi
          </h1>
          <p className="text-sm text-[var(--text-label)] mt-1">
            Crea i viaggi, assegna mezzo e autista e controlla lo stato.
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <Link
            href="/dashboard/trips/importa"
            className="ops-btn ops-btn--secondary ops-btn--sm"
          >
            <FileUp className="h-4 w-4" />
            <span className="hidden sm:inline">Importa rendiconto</span>
          </Link>
          <button
            onClick={openAddModal}
            className="ops-btn ops-btn--primary ops-btn--sm"
          >
            <Plus className="h-4 w-4" />
            <span>Aggiungi viaggio</span>
          </button>
        </div>
      </div>

      <TripSubnav active="trips" />

      {forecast && forecast.monthsUsed > 0 && (
        <Link
          href="/dashboard/trips/importa"
          className="ops-card flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 transition-colors hover:border-[var(--brand)]"
        >
          <div className="flex items-baseline gap-2">
            <span className="ops-label">Stima 12 mesi</span>
            <span className="font-mono text-sm font-semibold tabular-nums" style={{ color: "var(--text)" }}>
              € {Math.round(forecast.projected12m).toLocaleString("it-IT")}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[10px]" style={{ color: "var(--text-label)" }}>
              {forecast.monthsUsed} mes{forecast.monthsUsed === 1 ? "e" : "i"} · affidabilità{" "}
              {forecast.confidence.toLowerCase()}
            </span>
            <span className="chip chip-brand">Previsione</span>
          </div>
        </Link>
      )}

      {/* Trips Table */}
      <div className="bg-[var(--surface)] border border-[var(--surface-border)] rounded-xl overflow-hidden ">
        {loading ? (
          <div className="p-12 text-center text-[var(--text-label)] flex items-center justify-center space-x-2">
            <Loader2 className="w-5 h-5 animate-spin" />
            <span>Caricamento viaggi in corso...</span>
          </div>
        ) : trips.length === 0 ? (
          <EmptyState
            icon={Route}
            title="Nessun viaggio registrato"
            description="Crea il primo viaggio: cliente, tratta e date sono sufficienti. Mezzo e autista si possono assegnare dopo."
            actionLabel="Crea il primo viaggio"
            onAction={openAddModal}
          />
        ) : (
          <>
            <div className="grid gap-4 border-b border-[var(--surface-border)] p-4 lg:grid-cols-[minmax(240px,1fr)_auto] lg:items-end">
              <div className="flex flex-wrap items-center gap-1.5 lg:col-span-2">
                <span className="ops-label mr-1">Vista</span>
                {scopeOptions.map((option) => {
                  const active = scope === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setScope(option.value)}
                      className={`inline-flex min-h-8 items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                        active
                          ? "border-[var(--brand)] bg-[var(--brand)] text-[var(--bg-grad-a)]"
                          : "border-[var(--surface-border)] bg-[var(--surface-soft)] text-[var(--text-soft)] hover:border-[var(--text-label)] hover:text-[var(--text)]"
                      }`}
                    >
                      {option.label}
                      <span className="font-mono tabular-nums opacity-70">{option.count}</span>
                    </button>
                  );
                })}
                {(scope !== "TUTTI" || statusFilter !== "TUTTI" || searchQuery) && (
                  <button
                    type="button"
                    onClick={() => {
                      setScope("TUTTI");
                      setStatusFilter("TUTTI");
                      setSearchQuery("");
                    }}
                    className="ml-1 text-[11px] font-medium underline underline-offset-2"
                    style={{ color: "var(--text-label)" }}
                  >
                    Azzera
                  </button>
                )}
              </div>

              <label htmlFor="trip-search" className="block min-w-0">
                <span className="mb-1.5 block text-xs font-medium text-[var(--text-soft)]">Cerca per tratta, cliente o mezzo</span>
                <span className="relative block">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-label-soft)]" aria-hidden="true" />
                  <input
                    id="trip-search"
                    type="search"
                    value={searchQuery}
                    onChange={(event) => setSearchQuery(event.target.value)}
                    placeholder="Tratta, cliente o targa…"
                    className="ops-input pl-9"
                  />
                </span>
              </label>

              <div role="group" aria-label="Filtra i viaggi per stato" className="flex flex-wrap items-center gap-2">
                <span className="ops-label mr-1">Stato</span>
                {filterOptions.map((option) => {
                  const active = statusFilter === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setStatusFilter(option.value)}
                      className={`min-h-8 rounded-md border px-2.5 py-1 text-[11px] font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] ${
                        active
                          ? "border-[var(--brand)] bg-[var(--brand)] text-[var(--bg-grad-a)]"
                          : "border-[var(--surface-border)] bg-[var(--surface-soft)] text-[var(--text-soft)] hover:border-[var(--text-label)] hover:text-[var(--text)]"
                      }`}
                    >
                      {option.label} <span className="ml-1 font-mono tabular-nums">{option.count}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-[var(--text-soft)]">
              <thead className="bg-black/60 text-xs font-semibold text-[var(--text-label)] border-b border-[var(--surface-border)]">
                <tr>
                  <th className="px-4 py-2.5">Tratta</th>
                  <th className="hidden px-4 py-2.5 sm:table-cell">Ritiro</th>
                  <th className="hidden px-4 py-2.5 xl:table-cell">Merce</th>
                  <th className="hidden px-4 py-2.5 xl:table-cell">Mezzo</th>
                  <th className="hidden px-4 py-2.5 lg:table-cell">Autista</th>
                  <th className="hidden px-4 py-2.5 lg:table-cell">Margine</th>
                  <th className="hidden px-4 py-2.5 sm:table-cell">Stato</th>
                  <th className="px-4 py-2.5"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--surface-border)]">
                {filteredTrips.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-6 py-10 text-center text-sm text-[var(--text-label)]">
                      <p>Nessun viaggio corrisponde alla ricerca o al filtro scelto.</p>
                      <button
                        type="button"
                        onClick={() => {
                          setSearchQuery("");
                          setStatusFilter("TUTTI");
                          setScope("TUTTI");
                        }}
                        className="mt-3 font-semibold text-blue-300 underline underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-300"
                      >
                        Azzera filtri
                      </button>
                    </td>
                  </tr>
                ) : filteredTrips.map((t) => (
                  <tr key={t.id} className="hover:bg-[var(--surface-soft)] transition">
                    <td className="px-4 py-2.5">
                      <div className="flex items-center space-x-2 text-[var(--text)] font-medium">
                        <span className="capitalize">{t.luogoRitiro}</span>
                        <ArrowRight className="w-3.5 h-3.5 text-[var(--text-label-soft)]" />
                        <span className="capitalize">{t.luogoConsegna}</span>
                      </div>
                      {t.cliente && (
                        <p className="text-[11px] text-[var(--text-label-soft)] mt-0.5">Cliente: {t.cliente}</p>
                      )}
                      <p className="mt-0.5 font-mono text-[11px] text-[var(--text-label-soft)] sm:hidden">
                        Ritiro {new Date(t.dataRitiro).toLocaleDateString("it-IT")}
                      </p>
                      <div className="mt-1 sm:hidden">
                        <span className={`whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-semibold ${statusStyles[t.status] ?? statusStyles.DA_ASSEGNARE}`}>
                          {label(t.status)}
                        </span>
                      </div>
                      {(isLateTrip(t) || isMissingDocs(t) || isLowMargin(t)) && (
                        <div className="mt-1 flex flex-wrap items-center gap-1.5">
                          {isLateTrip(t) && (
                            <span
                              className="inline-flex items-center rounded border px-1.5 py-0.5 text-[10px] font-medium"
                              style={{
                                borderColor: "color-mix(in oklab, var(--danger) 35%, var(--surface-border))",
                                color: "var(--danger)",
                              }}
                            >
                              In ritardo
                            </span>
                          )}
                          {isMissingDocs(t) && (
                            <span
                              className="inline-flex items-center rounded border px-1.5 py-0.5 text-[10px] font-medium"
                              style={{
                                borderColor: "color-mix(in oklab, var(--warning) 35%, var(--surface-border))",
                                color: "var(--warning)",
                              }}
                            >
                              DDT/POD
                            </span>
                          )}
                          {isLowMargin(t) && (
                            <span
                              className="inline-flex items-center rounded border px-1.5 py-0.5 text-[10px] font-medium"
                              style={{
                                borderColor: "color-mix(in oklab, var(--brand) 35%, var(--surface-border))",
                                color: "var(--brand)",
                              }}
                            >
                              Margine basso
                            </span>
                          )}
                        </div>
                      )}
                    </td>
                    <td className="hidden px-4 py-2.5 text-xs font-mono text-[var(--text-label)] sm:table-cell">
                      {new Date(t.dataRitiro).toLocaleDateString("it-IT")}
                    </td>
                    <td className="hidden px-4 py-2.5 xl:table-cell">
                      <p className="text-[var(--text)]">{t.tipoMerce}</p>
                      <p className="text-[11px] text-[var(--text-label-soft)]">
                        {t.pesoKg} kg · {t.volumeM3} m³
                      </p>
                    </td>
                    <td className="hidden px-4 py-2.5 text-xs font-mono text-[var(--text-soft)] xl:table-cell">
                      {t.vehicle ? t.vehicle.targa : "—"}
                    </td>
                    <td className="hidden px-4 py-2.5 text-xs text-[var(--text-soft)] lg:table-cell">
                      {t.driver ? `${t.driver.nome} ${t.driver.cognome}` : "—"}
                    </td>
                    <td className="hidden px-4 py-2.5 lg:table-cell">
                      {t.prezzo != null ? (
                        <span className="text-xs font-semibold text-emerald-300">
                          € {(t.prezzo - (t.costo ?? 0)).toFixed(2)}
                        </span>
                      ) : (
                        <span className="text-xs text-[var(--text-label-soft)]">—</span>
                      )}
                    </td>
                    <td className="hidden px-4 py-2.5 sm:table-cell">
                      <span className={`whitespace-nowrap text-xs font-semibold px-3 py-1 rounded-full ${statusStyles[t.status] ?? statusStyles.DA_ASSEGNARE}`}>
                        {label(t.status)}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openAssign(t)}
                          title={t.driver ? "Riassegna autista e mezzo" : "Assegna autista e mezzo"}
                          aria-label={`Assegna viaggio ${t.luogoRitiro} - ${t.luogoConsegna}`}
                          className="inline-flex items-center space-x-1.5 text-xs font-semibold text-emerald-300 hover:text-emerald-200 bg-emerald-950/40 border border-emerald-800/60 px-2.5 py-1.5 rounded-lg transition"
                        >
                          <UserPlus className="w-3.5 h-3.5" />
                          <span className="hidden xl:inline">{t.driver ? "Riassegna" : "Assegna"}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => duplicateTrip(t)}
                          title="Duplica viaggio con date +1 giorno"
                          aria-label={`Duplica viaggio ${t.luogoRitiro} - ${t.luogoConsegna}`}
                          className="hidden items-center space-x-1.5 rounded-lg border border-[var(--surface-border)] bg-[var(--surface-strong)] px-2.5 py-1.5 text-xs font-semibold text-[var(--text-soft)] transition hover:text-[var(--text)] lg:inline-flex"
                        >
                          <Copy className="w-3.5 h-3.5" />
                          <span className="hidden xl:inline">Duplica</span>
                        </button>
                        <Link
                          href={`/dashboard/trips/${t.id}`}
                          aria-label={`Apri il dettaglio del viaggio ${t.luogoRitiro} - ${t.luogoConsegna}`}
                          className="inline-flex items-center space-x-1.5 text-xs font-semibold text-blue-300 hover:text-blue-200 bg-blue-950/40 border border-blue-800/60 px-3 py-1.5 rounded-lg transition"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          <span className="hidden xl:inline">Dettaglio</span>
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          </>
        )}
      </div>

      {/* Quick assign modal */}
      {assignTrip && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-[var(--surface)] border border-[var(--surface-border)] rounded-xl w-full max-w-md p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-lg font-semibold text-[var(--text)] flex items-center">
                  <UserPlus className="w-5 h-5 mr-2 text-emerald-400" /> Assegna viaggio
                </h3>
                <p className="mt-1 text-xs text-[var(--text-label)]">
                  {assignTrip.luogoRitiro} → {assignTrip.luogoConsegna} ·{" "}
                  {new Date(assignTrip.dataRitiro).toLocaleDateString("it-IT")}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAssignTrip(null)}
                aria-label="Chiudi"
                className="rounded-lg border border-[var(--surface-border)] p-2 text-[var(--text-label)] hover:text-[var(--text)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {assignError && (
              <div className="p-3 bg-red-950/60 border border-red-800 text-red-200 text-xs rounded-xl">
                {assignError}
              </div>
            )}

            {suggestionsLoading && (
              <p className="flex items-center gap-2 text-[11px] text-[var(--text-label)]">
                <Loader2 className="h-3.5 w-3.5 animate-spin" /> Calcolo dei consigli…
              </p>
            )}

            {suggestions && (
              <div className="rounded-xl border border-[var(--surface-border)] bg-[var(--surface-soft)] p-3">
                <p className="text-xs font-semibold text-[var(--text-label)]">Consigliati</p>
                {suggestions.vehicles.length > 0 && (
                  <div className="mt-2">
                    <p className="text-[11px] font-semibold text-[var(--text-label-soft)]">Mezzi</p>
                    <div className="mt-1 flex flex-wrap gap-1.5">
                      {suggestions.vehicles.map((vehicle) => (
                        <button
                          key={vehicle.id}
                          type="button"
                          onClick={() => setAssignVehicleId(vehicle.id)}
                          title={vehicle.reasons.join(" · ")}
                          className={`rounded-lg border px-2 py-1 text-[11px] font-semibold transition ${
                            assignVehicleId === vehicle.id
                              ? "border-emerald-600 bg-emerald-950/60 text-emerald-200"
                              : "border-[var(--surface-border)] bg-[var(--surface)] text-[var(--text-soft)] hover:border-emerald-700"
                          }`}
                        >
                          {vehicle.targa} · {label(vehicle.categoria)}
                        </button>
                      ))}
                    </div>
                    <p className="mt-1 text-[11px] text-[var(--text-label-soft)]">
                      {suggestions.vehicles[0].reasons.slice(0, 2).join(" · ")}
                    </p>
                  </div>
                )}
                {suggestions.drivers.length > 0 ? (
                  <div className="mt-2">
                    <p className="text-[11px] font-semibold text-[var(--text-label-soft)]">Autisti</p>
                    <div className="mt-1 flex flex-wrap gap-1.5">
                      {suggestions.drivers.map((driver) => (
                        <button
                          key={driver.id}
                          type="button"
                          onClick={() => setAssignDriverId(driver.id)}
                          title={driver.reasons.join(" · ")}
                          className={`rounded-lg border px-2 py-1 text-[11px] font-semibold transition ${
                            assignDriverId === driver.id
                              ? "border-emerald-600 bg-emerald-950/60 text-emerald-200"
                              : "border-[var(--surface-border)] bg-[var(--surface)] text-[var(--text-soft)] hover:border-emerald-700"
                          }`}
                        >
                          {driver.nome}
                        </button>
                      ))}
                    </div>
                    <p className="mt-1 text-[11px] text-[var(--text-label-soft)]">
                      {suggestions.drivers[0].reasons.slice(0, 2).join(" · ")}
                    </p>
                  </div>
                ) : (
                  <p className="mt-2 text-[11px] text-amber-300">
                    {suggestions.note ?? "Nessun autista consigliato."}
                  </p>
                )}
              </div>
            )}

            <form onSubmit={saveAssign} className="space-y-3 text-sm">
              <div>
                <label className="block text-xs font-semibold text-[var(--text-soft)] mb-1">
                  Autista *
                </label>
                <select
                  required
                  value={assignDriverId}
                  onChange={(e) => setAssignDriverId(e.target.value)}
                  className="w-full bg-[var(--surface-soft)] border border-[var(--surface-border)] focus:border-[var(--success)] rounded-xl px-4 py-2 text-[var(--text)] outline-none"
                >
                  <option value="">-- Seleziona autista --</option>
                  {drivers.map((driver) => (
                    <option key={driver.id} value={driver.id}>
                      {driver.nome} {driver.cognome}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--text-soft)] mb-1">
                  Mezzo (opzionale)
                </label>
                <select
                  value={assignVehicleId}
                  onChange={(e) => setAssignVehicleId(e.target.value)}
                  className="w-full bg-[var(--surface-soft)] border border-[var(--surface-border)] focus:border-[var(--success)] rounded-xl px-4 py-2 text-[var(--text)] outline-none font-mono text-xs"
                >
                  <option value="">-- Nessun mezzo --</option>
                  {vehicles.map((vehicle) => (
                    <option key={vehicle.id} value={vehicle.id}>
                      {vehicle.targa} · {label(vehicle.categoria)}
                    </option>
                  ))}
                </select>
              </div>

              <p className="text-[11px] text-[var(--text-label-soft)]">
                Se il viaggio è nel passato viene segnato come completato. L&apos;autista lo vede
                subito nella sua area personale.
              </p>

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setAssignTrip(null)}
                  className="rounded-lg border border-[var(--surface-border)] px-3 py-2 text-sm text-[var(--text-soft)]"
                  disabled={assignSaving}
                >
                  Annulla
                </button>
                {assignSaving ? (
                  <button
                    type="submit"
                    disabled
                    className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-3 py-2 text-sm font-semibold text-white opacity-50"
                  >
                    <Loader2 className="w-4 h-4 animate-spin" /> Assegnazione…
                  </button>
                ) : (
                  <HoldButton
                    variant="green"
                    holdDuration={1500}
                    holdingLabel="Continua a tenere premuto"
                    completeLabel="Viaggio assegnato"
                    onHoldComplete={() => saveAssign({ preventDefault: () => {} } as React.FormEvent)}
                    disabled={!assignDriverId}
                    className="min-h-10"
                  >
                    Tieni premuto per assegnare
                  </HoldButton>
                )}
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Trip Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-[var(--surface)] border border-[var(--surface-border)] rounded-xl w-full max-w-2xl p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-semibold text-[var(--text)] flex items-center">
              <Route className="w-5 h-5 mr-2 text-blue-400" /> Nuovo viaggio
            </h3>

            {error && (
              <div className="p-3 bg-red-950/60 border border-red-800 text-red-200 text-xs rounded-xl">
                {error}
              </div>
            )}

            <form onSubmit={handleCreate} className="space-y-4 text-sm">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="flex items-center text-xs font-semibold text-[var(--text-soft)] mb-1">
                    <MapPin className="w-3.5 h-3.5 mr-1 text-emerald-400" /> Luogo di Ritiro *
                  </label>
                  <input
                    type="text"
                    required
                    value={luogoRitiro}
                    onChange={(e) => setLuogoRitiro(e.target.value)}
                    placeholder="Es. Milano"
                    className="w-full bg-[var(--surface-soft)] border border-[var(--surface-border)] focus:border-[var(--brand)] rounded-xl px-4 py-2 text-[var(--text)] outline-none"
                  />
                </div>
                <div>
                  <label className="flex items-center text-xs font-semibold text-[var(--text-soft)] mb-1">
                    <MapPin className="w-3.5 h-3.5 mr-1 text-rose-400" /> Luogo di Consegna *
                  </label>
                  <input
                    type="text"
                    required
                    value={luogoConsegna}
                    onChange={(e) => setLuogoConsegna(e.target.value)}
                    placeholder="Es. Bari"
                    className="w-full bg-[var(--surface-soft)] border border-[var(--surface-border)] focus:border-[var(--brand)] rounded-xl px-4 py-2 text-[var(--text)] outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[var(--text-soft)] mb-1">
                    Data & Ora Ritiro *
                  </label>
                  <input
                    type="datetime-local"
                    required
                    value={dataRitiro}
                    onChange={(e) => setDataRitiro(e.target.value)}
                    className="w-full bg-[var(--surface-soft)] border border-[var(--surface-border)] focus:border-[var(--brand)] rounded-xl px-4 py-2 text-[var(--text)] outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[var(--text-soft)] mb-1">
                    Data & Ora Consegna *
                  </label>
                  <input
                    type="datetime-local"
                    required
                    value={dataConsegna}
                    onChange={(e) => setDataConsegna(e.target.value)}
                    className="w-full bg-[var(--surface-soft)] border border-[var(--surface-border)] focus:border-[var(--brand)] rounded-xl px-4 py-2 text-[var(--text)] outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--text-soft)] mb-1">
                  Tipologia Merce *
                </label>
                <input
                  type="text"
                  required
                  value={tipoMerce}
                  onChange={(e) => setTipoMerce(e.target.value)}
                  placeholder="Es. Frutta fresca"
                  className="w-full bg-[var(--surface-soft)] border border-[var(--surface-border)] focus:border-[var(--brand)] rounded-xl px-4 py-2 text-[var(--text)] outline-none"
                />
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[var(--text-soft)] mb-1">
                    Peso (kg)
                  </label>
                  <input
                    type="number"
                    value={pesoKg}
                    onChange={(e) => setPesoKg(e.target.value)}
                    className="w-full bg-[var(--surface-soft)] border border-[var(--surface-border)] focus:border-[var(--brand)] rounded-xl px-4 py-2 text-[var(--text)] outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[var(--text-soft)] mb-1">
                    Volume (m³)
                  </label>
                  <input
                    type="number"
                    value={volumeM3}
                    onChange={(e) => setVolumeM3(e.target.value)}
                    className="w-full bg-[var(--surface-soft)] border border-[var(--surface-border)] focus:border-[var(--brand)] rounded-xl px-4 py-2 text-[var(--text)] outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[var(--text-soft)] mb-1">
                    <Euro className="w-3 h-3 inline mr-1" /> Prezzo (€)
                  </label>
                  <input
                    type="number"
                    value={prezzo}
                    onChange={(e) => setPrezzo(e.target.value)}
                    placeholder="0.00"
                    className="w-full bg-[var(--surface-soft)] border border-[var(--surface-border)] focus:border-[var(--brand)] rounded-xl px-4 py-2 text-[var(--text)] outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[var(--text-soft)] mb-1">
                    Costo (€)
                  </label>
                  <input
                    type="number"
                    value={costo}
                    onChange={(e) => setCosto(e.target.value)}
                    placeholder="0.00"
                    className="w-full bg-[var(--surface-soft)] border border-[var(--surface-border)] focus:border-[var(--brand)] rounded-xl px-4 py-2 text-[var(--text)] outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[var(--text-soft)] mb-1">
                    Anagrafica cliente
                  </label>
                  <select
                    value={customerId}
                    onChange={(e) => selectCustomer(e.target.value)}
                    className="w-full bg-[var(--surface-soft)] border border-[var(--surface-border)] focus:border-[var(--brand)] rounded-xl px-4 py-2 text-[var(--text)] outline-none text-xs"
                  >
                    <option value="">Cliente occasionale / nuovo</option>
                    {customers.map((customer) => (
                      <option key={customer.id} value={customer.id}>
                        {customer.name}
                        {customer.city ? ` · ${customer.city}` : ""}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[var(--text-soft)] mb-1">
                    Cliente (opzionale)
                  </label>
                  <input
                    type="text"
                    value={cliente}
                    onChange={(e) => {
                      setCliente(e.target.value);
                      setCustomerId("");
                    }}
                    placeholder="Ragione sociale cliente"
                    className="w-full bg-[var(--surface-soft)] border border-[var(--surface-border)] focus:border-[var(--brand)] rounded-xl px-4 py-2 text-[var(--text)] outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="flex items-center text-xs font-semibold text-[var(--text-soft)] mb-1">
                    <Truck className="w-3.5 h-3.5 mr-1 text-emerald-400" /> Mezzo (opzionale)
                  </label>
                  <select
                    value={vehicleId}
                    onChange={(e) => setVehicleId(e.target.value)}
                    className="w-full bg-[var(--surface-soft)] border border-[var(--surface-border)] focus:border-[var(--brand)] rounded-xl px-4 py-2 text-[var(--text)] outline-none font-mono text-xs"
                  >
                    <option value="">-- Nessun mezzo --</option>
                    {vehicles.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.targa} · {label(v.categoria)}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="flex items-center text-xs font-semibold text-[var(--text-soft)] mb-1">
                    <User className="w-3.5 h-3.5 mr-1 text-[var(--brand)]" /> Autista (opzionale)
                  </label>
                  <select
                    value={driverId}
                    onChange={(e) => setDriverId(e.target.value)}
                    className="w-full bg-[var(--surface-soft)] border border-[var(--surface-border)] focus:border-[var(--brand)] rounded-xl px-4 py-2 text-[var(--text)] outline-none text-xs"
                  >
                    <option value="">-- Nessun autista --</option>
                    {drivers.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.nome} {d.cognome}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex justify-end space-x-3 pt-3 border-t border-[var(--surface-border)]">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 bg-[var(--surface-strong)] hover:bg-[var(--surface-border)] text-[var(--text-soft)] rounded-xl font-medium"
                >
                  Annulla
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl font-semibold flex items-center space-x-2"
                >
                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <span>Crea Viaggio</span>}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
