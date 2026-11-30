"use client";

import { soonPage } from "@/components/soon/soon-pages";
import { useEffect, useState } from "react";
import { Loader2, MapPin, Plus, Trash2, Edit3 } from "lucide-react";

interface Geofence {
  id: string;
  name: string;
  latCenter?: number | null;
  lngCenter?: number | null;
  raggioM: number;
  color: string;
  note?: string | null;
  createdAt: string;
}

const COLORS = ["#3b82f6", "#22c55e", "#f59e0b", "#ef4444", "#a855f7"];

function Original_GeofencePage() {
  const [items, setItems] = useState<Geofence[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Geofence | null>(null);

  const [name, setName] = useState("");
  const [lat, setLat] = useState("");
  const [lng, setLng] = useState("");
  const [raggio, setRaggio] = useState("1000");
  const [color, setColor] = useState("#3b82f6");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);

  const fetchAll = async () => {
    try {
      const res = await fetch("/api/geofence");
      const data = await res.json();
      if (data.items) setItems(data.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setName("");
    setLat("");
    setLng("");
    setRaggio("1000");
    setColor("#3b82f6");
    setNote("");
    setShowModal(true);
  };

  const openEdit = (g: Geofence) => {
    setEditing(g);
    setName(g.name);
    setLat(g.latCenter != null ? String(g.latCenter) : "");
    setLng(g.lngCenter != null ? String(g.lngCenter) : "");
    setRaggio(String(g.raggioM));
    setColor(g.color);
    setNote(g.note ?? "");
    setShowModal(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/geofence", {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: editing?.id,
          name,
          latCenter: lat || null,
          lngCenter: lng || null,
          raggioM: Number(raggio),
          color,
          note,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Errore nel salvataggio");
      setShowModal(false);
      fetchAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Eliminare l'area?")) return;
    try {
      const res = await fetch(`/api/geofence?id=${id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Errore eliminazione");
      fetchAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-[var(--text)] flex items-center">
            <MapPin className="w-6 h-6 mr-2.5 text-[var(--text-label)]" /> Aree e Geofence
          </h1>
          <p className="text-sm text-[var(--text-label)] mt-1">
            Zone personalizzate per il monitoraggio della flotta (alert di ingresso/uscita in arrivo).
          </p>
        </div>
        <button
          onClick={openCreate}
          className="bg-[var(--brand)] hover:bg-[var(--brand-strong)] text-white text-sm font-semibold px-4 py-2.5 rounded-xl   flex items-center space-x-2 transition"
        >
          <Plus className="w-4 h-4" /> <span>Nuova Area</span>
        </button>
      </div>

      {error && (
        <div className="p-4 bg-red-950/60 border border-red-800 text-red-200 text-sm rounded-xl">{error}</div>
      )}

      <div className="bg-[var(--surface)] border border-[var(--surface-border)] rounded-xl overflow-hidden ">
        {loading ? (
          <div className="p-12 text-center text-[var(--text-label)] flex items-center justify-center space-x-2">
            <Loader2 className="w-5 h-5 animate-spin" /> <span>Caricamento aree...</span>
          </div>
        ) : items.length === 0 ? (
          <div className="p-12 text-center text-[var(--text-label-soft)]">
            Nessuna area definita. Crea geofence personalizzate per il monitoraggio della tua flotta.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-[var(--text-soft)]">
              <thead className="bg-black/60 text-xs font-semibold text-[var(--text-label)]   border-b border-[var(--surface-border)]">
                <tr>
                  <th className="px-6 py-4">Area</th>
                  <th className="px-6 py-4">Centro</th>
                  <th className="px-6 py-4">Raggio</th>
                  <th className="px-6 py-4">Note</th>
                  <th className="px-6 py-4">Azioni</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--surface-border)]">
                {items.map((g) => (
                  <tr key={g.id} className="hover:bg-[var(--surface-soft)] transition">
                    <td className="px-6 py-4">
                      <div className="flex items-center space-x-2">
                        <span className="w-3 h-3 rounded-full" style={{ background: g.color }} />
                        <span className="font-semibold text-[var(--text)]">{g.name}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 font-mono text-xs text-[var(--text-label)]">
                      {g.latCenter != null && g.lngCenter != null
                        ? `${g.latCenter.toFixed(4)}, ${g.lngCenter.toFixed(4)}`
                        : <span className="text-[var(--text-label-soft)]">Da definire</span>}
                    </td>
                    <td className="px-6 py-4">
                      {g.raggioM >= 1000
                        ? `${(g.raggioM / 1000).toLocaleString("it-IT")} km`
                        : `${g.raggioM} m`}
                    </td>
                    <td className="px-6 py-4 text-xs text-[var(--text-label)]">{g.note || <span className="text-[var(--text-label-soft)]">—</span>}</td>
                    <td className="px-6 py-4">
                      <div className="flex items-center space-x-2">
                        <button
                          onClick={() => openEdit(g)}
                          className="text-blue-300 bg-blue-950/40 border border-blue-800/60 p-1.5 rounded-lg hover:bg-blue-900/60 transition"
                          title="Modifica"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(g.id)}
                          className="text-red-300 bg-red-950/40 border border-red-800/60 p-1.5 rounded-lg hover:bg-red-900/60 transition"
                          title="Elimina"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/60  z-50 flex items-center justify-center p-4">
          <div className="bg-[var(--surface)] border border-[var(--surface-border)] rounded-xl w-full max-w-md p-6  space-y-4">
            <h3 className="text-lg font-semibold text-[var(--text)] flex items-center">
              <MapPin className="w-5 h-5 mr-2 text-[var(--text-label)]" /> {editing ? "Modifica Area" : "Nuova Area"}
            </h3>
            {error && (
              <div className="p-3 bg-red-950/60 border border-red-800 text-red-200 text-xs rounded-xl">{error}</div>
            )}
            <form onSubmit={handleSave} className="space-y-4 text-sm">
              <div>
                <label className="block text-xs font-semibold text-[var(--text-soft)]  mb-1">Nome area *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="es. Base Milano Est"
                  className="w-full bg-[var(--surface-soft)] border border-[var(--surface-border)] focus:border-[var(--brand)] rounded-xl px-4 py-2 text-[var(--text)] outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[var(--text-soft)]  mb-1">Latitudine</label>
                  <input
                    type="number"
                    step="any"
                    value={lat}
                    onChange={(e) => setLat(e.target.value)}
                    placeholder="45.46"
                    className="w-full bg-[var(--surface-soft)] border border-[var(--surface-border)] focus:border-[var(--brand)] rounded-xl px-4 py-2 text-[var(--text)] outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[var(--text-soft)]  mb-1">Longitudine</label>
                  <input
                    type="number"
                    step="any"
                    value={lng}
                    onChange={(e) => setLng(e.target.value)}
                    placeholder="9.19"
                    className="w-full bg-[var(--surface-soft)] border border-[var(--surface-border)] focus:border-[var(--brand)] rounded-xl px-4 py-2 text-[var(--text)] outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--text-soft)]  mb-1">Raggio (metri)</label>
                <input
                  type="number"
                  required
                  min={1}
                  max={50000}
                  value={raggio}
                  onChange={(e) => setRaggio(e.target.value)}
                  className="w-full bg-[var(--surface-soft)] border border-[var(--surface-border)] focus:border-[var(--brand)] rounded-xl px-4 py-2 text-[var(--text)] outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--text-soft)]  mb-1">Colore</label>
                <div className="flex items-center space-x-2">
                  {COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setColor(c)}
                      className={`w-7 h-7 rounded-full transition ring-2 ring-offset-2 ring-offset-[var(--surface)] ${
                        color === c ? "ring-white" : "ring-transparent"
                      }`}
                      style={{ background: c }}
                    />
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--text-soft)]  mb-1">Note</label>
                <textarea
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  rows={2}
                  className="w-full bg-[var(--surface-soft)] border border-[var(--surface-border)] focus:border-[var(--brand)] rounded-xl px-4 py-2 text-[var(--text)] outline-none"
                />
              </div>
              <div className="flex justify-end space-x-3 pt-3 border-t border-[var(--surface-border)]">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 bg-[var(--surface-strong)] hover:bg-[var(--surface-border)] text-[var(--text-soft)] rounded-xl font-medium"
                >
                  Annulla
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 bg-[var(--brand)] hover:bg-[var(--brand-strong)] text-white rounded-xl font-semibold flex items-center space-x-2"
                >
                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <span>Salva Area</span>}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

/** Wrapper SOON: mostra l'anteprima "In arrivo"; la pagina originale resta invariata sopra. */
export default function GeofencePage() {
  return soonPage("geofence");
}
