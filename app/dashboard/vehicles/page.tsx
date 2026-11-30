"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Car,
  Plus,
  Loader2,
  FileText,
  Trash2,
  FileWarning,
  CalendarClock,
  ExternalLink,
  X,
  BarChart3,
  Pencil,
} from "lucide-react";
import { UploadButton } from "@/lib/uploadthing";
import { label } from "@/lib/labels";
import EmptyState from "@/components/ops/EmptyState";

interface VehicleDocument {
  id: string;
  tipo: string;
  dataScadenza: string;
  fileUrl?: string | null;
  createdAt: string;
}

interface Vehicle {
  id: string;
  targa: string;
  categoria: string;
  portataMaxKg: number;
  volumeMaxM3: number;
  status: string;
  createdAt: string;
  documents?: VehicleDocument[];
  drivers?: { id: string; nome: string; cognome: string }[];
}

interface ExternalGeotabDevice {
  geotabId: string;
  name: string | null;
  licensePlate: string | null;
  vehicleIdentificationNumber: string | null;
  latitude: number | null;
  longitude: number | null;
  isDeviceCommunicating: boolean;
  speedKph: number | null;
  linkedLocalVehicleId?: string | null;
}

const DOC_TYPES = ["ASSICURAZIONE", "REVISIONE", "TAGLIANDO", "BOLLO"];

const daysUntil = (iso: string) =>
  Math.ceil((new Date(iso).getTime() - Date.now()) / 86400000);

function docBadge(dataScadenza: string) {
  const days = daysUntil(dataScadenza);
  if (days < 0)
    return { label: "SCADUTO", cls: "bg-red-950 text-red-300 border border-red-800/60" };
  if (days <= 30)
    return { label: `ENTRO ${days} G`, cls: "bg-amber-950 text-amber-300 border border-amber-800/60" };
  return { label: "VALIDO", cls: "bg-emerald-950 text-emerald-300 border border-emerald-800/60" };
}

export default function VehiclesPage() {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [geotabDevices, setGeotabDevices] = useState<ExternalGeotabDevice[]>([]);
  const [geotabSnapshotAt, setGeotabSnapshotAt] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);

  // Add vehicle form
  const [targa, setTarga] = useState("");
  const [categoria, setCategoria] = useState("FRIGO");
  const [portataMaxKg, setPortataMaxKg] = useState("3500");
  const [volumeMaxM3, setVolumeMaxM3] = useState("18");
  const [status, setStatus] = useState("DISPONIBILE");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // Edit vehicle state
  const [editVehicle, setEditVehicle] = useState<Vehicle | null>(null);
  const [editTarga, setEditTarga] = useState("");
  const [editCategoria, setEditCategoria] = useState("FRIGO");
  const [editPortata, setEditPortata] = useState("");
  const [editVolume, setEditVolume] = useState("");
  const [editStatus, setEditStatus] = useState("DISPONIBILE");
  const [editSaving, setEditSaving] = useState(false);
  const [editError, setEditError] = useState("");
  const [rowBusy, setRowBusy] = useState<string | null>(null);
  const geotabByLocalVehicle = new Map(
    geotabDevices.filter((device) => device.linkedLocalVehicleId).map((device) => [device.linkedLocalVehicleId!, device])
  );
  const unmatchedGeotabDevices = geotabDevices.filter((device) => !device.linkedLocalVehicleId);

  // Documents modal
  const [docVehicle, setDocVehicle] = useState<Vehicle | null>(null);
  const [docs, setDocs] = useState<VehicleDocument[]>([]);
  const [docLoading, setDocLoading] = useState(false);
  const [docSaving, setDocSaving] = useState(false);
  const [docError, setDocError] = useState("");
  const [docTipo, setDocTipo] = useState("ASSICURAZIONE");
  const [docScadenza, setDocScadenza] = useState("");
  const [docFileUrl, setDocFileUrl] = useState("");
  const [docUploaded, setDocUploaded] = useState(false);

  const fetchVehicles = async () => {
    try {
      const res = await fetch("/api/vehicles");
      const data = await res.json();
      if (data.vehicles) setVehicles(data.vehicles);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
    try {
      const res = await fetch("/api/integrazioni");
      if (!res.ok) return;
      const data = await res.json();
      const geotab = (data.connessioni ?? []).find(
        (connection: { provider?: string; geotabSnapshot?: { devices?: ExternalGeotabDevice[]; snapshotAt?: string | null } }) =>
          connection.provider === "GEOTAB"
      );
      setGeotabDevices(geotab?.geotabSnapshot?.devices ?? []);
      setGeotabSnapshotAt(geotab?.geotabSnapshot?.snapshotAt ?? null);
    } catch {
      // La vista veicoli locali resta disponibile anche senza permesso al catalogo integrazioni.
    }
  };

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void fetchVehicles();
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const handleAddVehicle = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/vehicles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targa, categoria, portataMaxKg, volumeMaxM3, status }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Errore nel salvataggio del veicolo");
      setTarga("");
      setShowAddModal(false);
      fetchVehicles();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setSaving(false);
    }
  };

  const openEdit = (v: Vehicle) => {
    setEditVehicle(v);
    setEditTarga(v.targa);
    setEditCategoria(v.categoria);
    setEditPortata(String(v.portataMaxKg));
    setEditVolume(String(v.volumeMaxM3));
    setEditStatus(v.status);
    setEditError("");
  };

  const handleEditVehicle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editVehicle) return;
    setEditSaving(true);
    setEditError("");
    try {
      const res = await fetch(`/api/vehicles/${editVehicle.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targa: editTarga,
          categoria: editCategoria,
          portataMaxKg: editPortata,
          volumeMaxM3: editVolume,
          status: editStatus,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Errore nell'aggiornamento del mezzo");
      setEditVehicle(null);
      fetchVehicles();
    } catch (err) {
      setEditError(err instanceof Error ? err.message : String(err));
    } finally {
      setEditSaving(false);
    }
  };

  const handleDeleteVehicle = async (v: Vehicle) => {
    if (!window.confirm(`Eliminare il mezzo ${v.targa}? L'operazione non è reversibile.`)) return;
    setRowBusy(v.id);
    setError("");
    try {
      const res = await fetch(`/api/vehicles/${v.id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Errore nell'eliminazione");
      fetchVehicles();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setRowBusy(null);
    }
  };

  const openDocs = async (v: Vehicle) => {
    setDocVehicle(v);
    setDocs([]);
    setDocError("");
    setDocTipo("ASSICURAZIONE");
    setDocScadenza("");
    setDocFileUrl("");
    setDocUploaded(false);
    setDocLoading(true);
    try {
      const res = await fetch(`/api/vehicles/${v.id}/documents`);
      const data = await res.json();
      if (data.documents) setDocs(data.documents);
    } catch (err) {
      setDocError(err instanceof Error ? err.message : String(err));
    } finally {
      setDocLoading(false);
    }
  };

  const handleAddDoc = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!docVehicle) return;
    setDocSaving(true);
    setDocError("");
    try {
      const res = await fetch(`/api/vehicles/${docVehicle.id}/documents`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tipo: docTipo,
          dataScadenza: new Date(docScadenza).toISOString(),
          fileUrl: docFileUrl || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Errore nel salvataggio del documento");
      setDocScadenza("");
      setDocFileUrl("");
      setDocUploaded(false);
      fetchVehicles();
      openDocs(docVehicle);
    } catch (err) {
      setDocError(err instanceof Error ? err.message : String(err));
    } finally {
      setDocSaving(false);
    }
  };

  const handleDeleteDoc = async (doc: VehicleDocument) => {
    if (!docVehicle) return;
    if (!window.confirm(`Eliminare il documento ${label(doc.tipo)}?`)) return;
    try {
      const res = await fetch(`/api/vehicles/${docVehicle.id}/documents/${doc.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Errore nell'eliminazione");
      fetchVehicles();
      openDocs(docVehicle);
    } catch (err) {
      setDocError(err instanceof Error ? err.message : String(err));
    }
  };

  const alerts = vehicles
    .flatMap((v) => (v.documents ?? []).map((d) => ({ ...d, targa: v.targa })))
    .filter((d) => daysUntil(d.dataScadenza) <= 30)
    .sort((a, b) => new Date(a.dataScadenza).getTime() - new Date(b.dataScadenza).getTime());

  const hasExpired = alerts.some((d) => daysUntil(d.dataScadenza) < 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-[var(--text)] flex items-center">
            <Car className="w-6 h-6 mr-2.5 text-emerald-400" /> Gestione Flotta Veicoli
          </h1>
          <p className="text-sm text-[var(--text-label)] mt-1">
            Veicoli, stato operativo e documenti con scadenze.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/dashboard/analytics?scope=veicolo" className="ops-btn ops-btn--secondary ops-btn--sm">
            <BarChart3 className="h-4 w-4" /><span>Analisi mezzi</span>
          </Link>
          <button
            onClick={() => setShowAddModal(true)}
            className="ops-btn ops-btn--primary ops-btn--sm"
          >
            <Plus className="h-4 w-4" />
            <span>Aggiungi Veicolo</span>
          </button>
        </div>
      </div>

      {alerts.length > 0 && (
        <div
          className={`p-4 rounded-xl border flex items-start space-x-3 ${
            hasExpired ? "bg-red-950/60 border-red-800/60" : "bg-amber-950/60 border-amber-800/60"
          }`}
        >
          <FileWarning className={`w-5 h-5 flex-shrink-0 mt-0.5 ${hasExpired ? "text-red-400" : "text-amber-400"}`} />
          <div className="text-sm">
            <p className={`font-semibold ${hasExpired ? "text-red-200" : "text-amber-200"}`}>
              {alerts.length} documenti {hasExpired ? "scaduti o in scadenza" : "in scadenza"}
            </p>
            <ul className="mt-1 space-y-0.5 text-xs">
              {alerts.map((d) => {
                const b = docBadge(d.dataScadenza);
                return (
                  <li key={d.id} className="text-[var(--text-soft)]">
                    <span className="font-mono font-semibold">{d.targa}</span> · {label(d.tipo)} ·{" "}
                    {new Date(d.dataScadenza).toLocaleDateString("it-IT")}{" "}
                    <span className={`ml-1 px-1.5 py-0.5 rounded font-semibold ${b.cls}`}>{b.label}</span>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      )}

      {geotabSnapshotAt && (
        <section className="overflow-hidden rounded-xl border border-sky-800/60 bg-[var(--surface)]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--surface-border)] px-5 py-4">
            <div>
              <h2 className="text-sm font-semibold   text-[var(--text)]">Dispositivi Geotab · sola lettura</h2>
              <p className="mt-1 text-[11px] text-[var(--text-label)]">Non sono ancora veicoli Truck Radar: categoria, portata e volume vanno confermati prima dell&apos;import.</p>
            </div>
            {geotabSnapshotAt && <span className="text-[11px] text-[var(--text-label)]">Lettura {new Date(geotabSnapshotAt).toLocaleString("it-IT")}</span>}
          </div>
          {geotabDevices.length === 0 ? (
            <p className="px-5 py-6 text-sm text-[var(--text-label)]">Lettura completata ma nessun dispositivo è visibile all&apos;utente API. Verifica database, gruppi e permessi in MyGeotab.</p>
          ) : unmatchedGeotabDevices.length === 0 ? (
            <p className="px-5 py-6 text-sm text-emerald-200">Tutti i dispositivi Geotab sono associati a un mezzo Truck Radar tramite targa.</p>
          ) : <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-[var(--text-soft)]">
              <thead className="bg-[var(--surface-soft)] text-[11px] font-semibold   text-[var(--text-label)]">
                <tr><th className="px-5 py-3">Targa</th><th className="px-5 py-3">Dispositivo</th><th className="px-5 py-3">VIN</th><th className="px-5 py-3">Posizione</th><th className="px-5 py-3">Stato dispositivo</th></tr>
              </thead>
              <tbody className="divide-y divide-[var(--surface-border)]">
                {unmatchedGeotabDevices.map((device) => (
                  <tr key={device.geotabId}>
                    <td className="px-5 py-3 font-mono font-semibold text-[var(--text)]">{device.licensePlate || "—"}</td>
                    <td className="px-5 py-3">{device.name || "—"}</td>
                    <td className="px-5 py-3 font-mono text-xs">{device.vehicleIdentificationNumber || "—"}</td>
                    <td className="px-5 py-3 text-xs">{device.latitude != null && device.longitude != null ? `${device.latitude.toFixed(5)}, ${device.longitude.toFixed(5)}` : "Nessuna posizione recente"}</td>
                    <td className="px-5 py-3 text-xs">{device.isDeviceCommunicating ? "Comunica" : "Non comunica / dato assente"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>}
        </section>
      )}

      <div className="bg-[var(--surface)] border border-[var(--surface-border)] rounded-xl overflow-hidden ">
        {loading ? (
          <div className="p-12 text-center text-[var(--text-label)] flex items-center justify-center space-x-2">
            <Loader2 className="w-5 h-5 animate-spin" />
            <span>Caricamento veicoli in corso...</span>
          </div>
        ) : vehicles.length === 0 ? (
          <EmptyState
            icon={Car}
            title="Nessun veicolo in flotta"
            description="Aggiungi targa, portata e documenti: bastano pochi secondi e il mezzo è subito assegnabile ai viaggi."
            actionLabel="Aggiungi il primo veicolo"
            onAction={() => setShowAddModal(true)}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-[var(--text-soft)]">
              <thead className="bg-black/60 text-xs font-semibold text-[var(--text-label)]   border-b border-[var(--surface-border)]">
                <tr>
                  <th className="px-6 py-4">Targa</th>
                  <th className="px-6 py-4">Categoria</th>
                  <th className="hidden px-6 py-4 lg:table-cell">Portata (kg)</th>
                  <th className="hidden px-6 py-4 lg:table-cell">Volume (m³)</th>
                  <th className="px-6 py-4">Stato Operativo</th>
                  <th className="hidden px-6 py-4 xl:table-cell">Geotab</th>
                  <th className="hidden px-6 py-4 xl:table-cell">Autista Assegnato</th>
                  <th className="px-6 py-4">Documenti</th>
                  <th className="px-6 py-4">Azioni</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--surface-border)]">
                {vehicles.map((v) => {
                  const geo = geotabByLocalVehicle.get(v.id);
                  return (
                  <tr key={v.id} className="hover:bg-[var(--surface-soft)] transition">
                    <td className="px-6 py-4 font-mono font-semibold text-[var(--text)]">{v.targa}</td>
                    <td className="px-6 py-4">
                      <span className="bg-[var(--surface-strong)] text-[var(--text)] px-2.5 py-1 rounded-md text-xs font-semibold">
                        {label(v.categoria)}
                      </span>
                    </td>
                    <td className="hidden px-6 py-4 lg:table-cell">{v.portataMaxKg} kg</td>
                    <td className="hidden px-6 py-4 lg:table-cell">{v.volumeMaxM3} m³</td>
                    <td className="px-6 py-4">
                      <span
                        className={`text-xs font-semibold px-3 py-1 rounded-full ${
                          v.status === "DISPONIBILE"
                            ? "bg-emerald-950 text-emerald-300 border border-emerald-800/60"
                            : v.status === "IN_MANUTENZIONE"
                            ? "bg-red-950 text-red-300 border border-red-800/60"
                            : "bg-amber-950 text-amber-300 border border-amber-800/60"
                        }`}
                      >
                        {label(v.status)}
                      </span>
                    </td>
                    <td className="hidden px-6 py-4 text-xs xl:table-cell">
                      {geo ? (
                        <span className="text-sky-200">
                          {geo.latitude != null && geo.longitude != null
                            ? `${geo.latitude.toFixed(4)}, ${geo.longitude.toFixed(4)}${geo.speedKph != null ? ` · ${geo.speedKph.toFixed(0)} km/h` : ""}`
                            : "Collegato · GPS assente"}
                        </span>
                      ) : <span className="text-[var(--text-label-soft)]">—</span>}
                    </td>
                    <td className="hidden px-6 py-4 text-xs text-[var(--text-label)] font-mono xl:table-cell">
                      {v.drivers && v.drivers.length > 0
                        ? `${v.drivers[0].nome} ${v.drivers[0].cognome}`
                        : "Nessun Autista"}
                    </td>
                    <td className="px-6 py-4">
                      <button
                        onClick={() => openDocs(v)}
                        aria-label={`Documenti di ${v.targa}: ${(v.documents ?? []).length}`}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--surface-border)] bg-[var(--surface-soft)] px-2.5 py-1.5 text-xs font-semibold text-[var(--brand)] transition-colors hover:bg-[var(--surface-border)]"
                      >
                        <FileText className="h-3.5 w-3.5" />
                        <span className="tabular-nums">{(v.documents ?? []).length}</span>
                      </button>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => openEdit(v)}
                          aria-label={`Modifica ${v.targa}`}
                          title="Modifica mezzo"
                          className="grid h-8 w-8 place-items-center rounded-lg border border-[var(--surface-border)] bg-[var(--surface-strong)] text-[var(--text)] transition-colors hover:bg-[var(--surface-border)]"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={() => handleDeleteVehicle(v)}
                          disabled={rowBusy === v.id}
                          aria-label={`Elimina ${v.targa}`}
                          title="Elimina mezzo"
                          className="grid h-8 w-8 place-items-center rounded-lg border border-red-800/60 bg-red-950/40 text-red-300 transition-colors hover:bg-red-900/50 disabled:opacity-50"
                        >
                          {rowBusy === v.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
                        </button>
                      </div>
                    </td>
                  </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Edit Vehicle Modal */}
      {editVehicle && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 ">
          <div className="w-full max-w-md space-y-4 rounded-xl border border-[var(--surface-border)] bg-[var(--surface)] p-6 ">
            <h3 className="flex items-center text-lg font-semibold text-[var(--text)]">
              <Pencil className="mr-2 h-5 w-5 text-emerald-400" /> Modifica Veicolo {editVehicle.targa}
            </h3>
            {editError && (
              <div className="rounded-xl border border-red-800 bg-red-950/60 p-3 text-xs text-red-200">{editError}</div>
            )}
            <form onSubmit={handleEditVehicle} className="space-y-4 text-sm">
              <div>
                <label className="mb-1 block text-xs font-semibold  text-[var(--text-soft)]">Targa Veicolo *</label>
                <input
                  type="text"
                  required
                  value={editTarga}
                  onChange={(e) => setEditTarga(e.target.value)}
                  className="w-full rounded-xl border border-[var(--surface-border)] bg-[var(--surface-soft)] px-4 py-2 font-mono text-[var(--text)] outline-none focus:border-[var(--success)]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold  text-[var(--text-soft)]">Categoria *</label>
                <select
                  value={editCategoria}
                  onChange={(e) => setEditCategoria(e.target.value)}
                  className="w-full rounded-xl border border-[var(--surface-border)] bg-[var(--surface-soft)] px-4 py-2 text-[var(--text)] outline-none focus:border-[var(--success)]"
                >
                  <option value="FRIGO">FRIGO</option>
                  <option value="TELONATO">TELONATO</option>
                  <option value="SPONDA_IDRAULICA">SPONDA_IDRAULICA</option>
                  <option value="CISTERNA">CISTERNA</option>
                  <option value="ADR">ADR</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold  text-[var(--text-soft)]">Portata Max (Kg)</label>
                  <input
                    type="number"
                    required
                    value={editPortata}
                    onChange={(e) => setEditPortata(e.target.value)}
                    className="w-full rounded-xl border border-[var(--surface-border)] bg-[var(--surface-soft)] px-4 py-2 text-[var(--text)] outline-none focus:border-[var(--success)]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold  text-[var(--text-soft)]">Volume Max (M³)</label>
                  <input
                    type="number"
                    required
                    value={editVolume}
                    onChange={(e) => setEditVolume(e.target.value)}
                    className="w-full rounded-xl border border-[var(--surface-border)] bg-[var(--surface-soft)] px-4 py-2 text-[var(--text)] outline-none focus:border-[var(--success)]"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold  text-[var(--text-soft)]">Stato</label>
                <select
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value)}
                  className="w-full rounded-xl border border-[var(--surface-border)] bg-[var(--surface-soft)] px-4 py-2 text-[var(--text)] outline-none focus:border-[var(--success)]"
                >
                  <option value="DISPONIBILE">DISPONIBILE</option>
                  <option value="IN_VIAGGIO">IN_VIAGGIO</option>
                  <option value="IN_MANUTENZIONE">IN_MANUTENZIONE</option>
                  <option value="NON_IDONEO">NON_IDONEO</option>
                </select>
              </div>
              <div className="flex justify-end space-x-3 border-t border-[var(--surface-border)] pt-3">
                <button
                  type="button"
                  onClick={() => setEditVehicle(null)}
                  className="rounded-xl bg-[var(--surface-strong)] px-4 py-2 font-medium text-[var(--text-soft)] hover:bg-[var(--surface-border)]"
                >
                  Annulla
                </button>
                <button
                  type="submit"
                  disabled={editSaving}
                  className="flex items-center space-x-2 rounded-xl bg-emerald-600 px-5 py-2 font-semibold text-white hover:bg-emerald-500"
                >
                  {editSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <span>Salva modifiche</span>}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Vehicle Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/60  z-50 flex items-center justify-center p-4">
          <div className="bg-[var(--surface)] border border-[var(--surface-border)] rounded-xl w-full max-w-md p-6  space-y-4">
            <h3 className="text-lg font-semibold text-[var(--text)] flex items-center">
              <Car className="w-5 h-5 mr-2 text-emerald-400" /> Nuovo Veicolo Flotta
            </h3>
            {error && (
              <div className="p-3 bg-red-950/60 border border-red-800 text-red-200 text-xs rounded-xl">{error}</div>
            )}
            <form onSubmit={handleAddVehicle} className="space-y-4 text-sm">
              <div>
                <label className="block text-xs font-semibold text-[var(--text-soft)]  mb-1">Targa Veicolo *</label>
                <input
                  type="text"
                  required
                  value={targa}
                  onChange={(e) => setTarga(e.target.value)}
                  placeholder="AB123CD"
                  className="w-full bg-[var(--surface-soft)] border border-[var(--surface-border)] focus:border-[var(--success)] rounded-xl px-4 py-2 text-[var(--text)] font-mono outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--text-soft)]  mb-1">Categoria *</label>
                <select
                  value={categoria}
                  onChange={(e) => setCategoria(e.target.value)}
                  className="w-full bg-[var(--surface-soft)] border border-[var(--surface-border)] focus:border-[var(--success)] rounded-xl px-4 py-2 text-[var(--text)] outline-none"
                >
                  <option value="FRIGO">FRIGO</option>
                  <option value="TELONATO">TELONATO</option>
                  <option value="SPONDA_IDRAULICA">SPONDA_IDRAULICA</option>
                  <option value="CISTERNA">CISTERNA</option>
                  <option value="ADR">ADR</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[var(--text-soft)]  mb-1">Portata Max (Kg)</label>
                  <input
                    type="number"
                    required
                    value={portataMaxKg}
                    onChange={(e) => setPortataMaxKg(e.target.value)}
                    className="w-full bg-[var(--surface-soft)] border border-[var(--surface-border)] focus:border-[var(--success)] rounded-xl px-4 py-2 text-[var(--text)] outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[var(--text-soft)]  mb-1">Volume Max (M³)</label>
                  <input
                    type="number"
                    required
                    value={volumeMaxM3}
                    onChange={(e) => setVolumeMaxM3(e.target.value)}
                    className="w-full bg-[var(--surface-soft)] border border-[var(--surface-border)] focus:border-[var(--success)] rounded-xl px-4 py-2 text-[var(--text)] outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--text-soft)]  mb-1">Stato Iniziale</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className="w-full bg-[var(--surface-soft)] border border-[var(--surface-border)] focus:border-[var(--success)] rounded-xl px-4 py-2 text-[var(--text)] outline-none"
                >
                  <option value="DISPONIBILE">DISPONIBILE</option>
                  <option value="IN_MANUTENZIONE">IN_MANUTENZIONE</option>
                  <option value="NON_IDONEO">NON_IDONEO</option>
                </select>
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
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-semibold flex items-center space-x-2"
                >
                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <span>Salva Veicolo</span>}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Documents Modal */}
      {docVehicle && (
        <div className="fixed inset-0 bg-black/60  z-50 flex items-center justify-center p-4">
          <div className="bg-[var(--surface)] border border-[var(--surface-border)] rounded-xl w-full max-w-lg p-6  space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-[var(--text)] flex items-center">
                <FileText className="w-5 h-5 mr-2 text-blue-400" /> Documenti — {docVehicle.targa}
              </h3>
              <button onClick={() => setDocVehicle(null)} className="text-[var(--text-label)] hover:text-white transition">
                <X className="w-5 h-5" />
              </button>
            </div>

            {docError && (
              <div className="p-3 bg-red-950/60 border border-red-800 text-red-200 text-xs rounded-xl">{docError}</div>
            )}

            {docLoading ? (
              <div className="p-8 text-center text-[var(--text-label)] flex items-center justify-center space-x-2">
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>Caricamento documenti...</span>
              </div>
            ) : docs.length === 0 ? (
              <p className="text-sm text-[var(--text-label-soft)]">Nessun documento registrato per questo veicolo.</p>
            ) : (
              <div className="space-y-2">
                {docs.map((d) => {
                  const b = docBadge(d.dataScadenza);
                  return (
                    <div
                      key={d.id}
                      className="p-3.5 bg-[var(--surface-soft)] border border-[var(--surface-border)] rounded-xl flex items-center justify-between"
                    >
                      <div>
                        <div className="flex items-center space-x-2">
                          <span className="text-sm font-semibold text-[var(--text)]">{label(d.tipo)}</span>
                          <span className={`text-[11px] font-semibold px-2 py-0.5 rounded ${b.cls}`}>{b.label}</span>
                        </div>
                        <p className="text-xs font-mono text-[var(--text-label)] mt-0.5">
                          <CalendarClock className="w-3 h-3 inline mr-1" />
                          {new Date(d.dataScadenza).toLocaleDateString("it-IT")}
                        </p>
                      </div>
                      <div className="flex items-center space-x-2">
                        {d.fileUrl && (
                          <a
                            href={d.fileUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="text-blue-300 hover:text-blue-200 bg-blue-950/40 border border-blue-800/60 p-2 rounded-lg transition"
                            title="Apri documento"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        )}
                        <button
                          onClick={() => handleDeleteDoc(d)}
                          className="text-red-300 hover:text-red-200 bg-red-950/40 border border-red-800/60 p-2 rounded-lg transition"
                          title="Elimina"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <form onSubmit={handleAddDoc} className="space-y-3 pt-3 border-t border-[var(--surface-border)] text-sm">
              <p className="text-xs font-semibold text-[var(--text-soft)] ">Aggiungi documento</p>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[var(--text-soft)]  mb-1">Tipo *</label>
                  <select
                    value={docTipo}
                    onChange={(e) => setDocTipo(e.target.value)}
                    className="w-full bg-[var(--surface-soft)] border border-[var(--surface-border)] focus:border-[var(--brand)] rounded-xl px-3 py-2 text-[var(--text)] outline-none"
                  >
                    {DOC_TYPES.map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[var(--text-soft)]  mb-1">Scadenza *</label>
                  <input
                    type="date"
                    required
                    value={docScadenza}
                    onChange={(e) => setDocScadenza(e.target.value)}
                    className="w-full bg-[var(--surface-soft)] border border-[var(--surface-border)] focus:border-[var(--brand)] rounded-xl px-3 py-2 text-[var(--text)] outline-none"
                  />
                </div>
              </div>

              <div className="flex items-center space-x-3">
                <UploadButton
                  endpoint="vehicleDocument"
                  appearance={{
                    button:
                      "bg-[var(--surface-strong)] hover:bg-[var(--surface-border)] text-[var(--text)] text-xs font-medium rounded-xl px-3 py-2",
                    allowedContent: "text-[11px] text-[var(--text-label-soft)]",
                  }}
                  onClientUploadComplete={(res) => {
                      const f = res[0];
                      setDocFileUrl(f.url);
                      setDocUploaded(true);
                    }}
                    onUploadError={(e) => setDocError(e.message)}
                  />
                  {docUploaded && (
                    <span className="text-xs text-emerald-300 flex items-center space-x-1">
                      <ExternalLink className="w-3 h-3" />
                      <span>File caricato</span>
                    </span>
                  )}
              </div>

              <div className="flex justify-end pt-1">
                <button
                  type="submit"
                  disabled={docSaving}
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl font-semibold flex items-center space-x-2"
                >
                  {docSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <span>Salva Documento</span>}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
