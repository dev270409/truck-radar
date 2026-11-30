"use client";

import { useEffect, useState } from "react";
import { label, fileNameLabel } from "@/lib/labels";
import {
  ShieldCheck,
  Loader2,
  CheckCircle2,
  FileText,
  ExternalLink,
  RefreshCcw,
  ShieldAlert,
  Sparkles,
  ScanText,
} from "lucide-react";

interface KycDocument {
  id: string;
  tipo: string;
  fileUrl: string;
  fileName: string;
  status: "IN_ATTESA" | "VERIFICATO" | "RIFIUTATO";
  verifiedBy?: string | null;
  verifiedAt?: string | null;
  createdAt: string;
}

const STATUS_STYLES: Record<KycDocument["status"], string> = {
  IN_ATTESA: "bg-amber-950 text-amber-300 border-amber-800/60",
  VERIFICATO: "bg-emerald-950 text-emerald-300 border-emerald-800/60",
  RIFIUTATO: "bg-red-950 text-red-300 border-red-800/60",
};

const LEVEL1_TYPES = ["PARTITA_IVA", "DOCUMENTO_IDENTITA_LEGALE_RAPPRESENTANTE"];
const LEVEL2_TYPES = [
  "LICENZA_CONTO_TERZI",
  "ALBO_TRASPORTATORI",
  "LICENZA_REN",
  "POLIZZA_ASSICURATIVA_CMR",
  "DURC",
  "DELEGA_POTERI_FIRMA",
];

const TIPO_LABELS: Record<string, string> = {
  PARTITA_IVA: "Partita IVA",
  DOCUMENTO_IDENTITA_LEGALE_RAPPRESENTANTE: "Documento Identità Legale Rappresentante",
  LICENZA_CONTO_TERZI: "Licenza Conto Terzi",
  ALBO_TRASPORTATORI: "Iscrizione Albo Autotrasportatori",
  LICENZA_REN: "Licenza REN (Registro Elettronico Nazionale)",
  POLIZZA_ASSICURATIVA_CMR: "Polizza Assicurativa CMR Merci",
  DURC: "DURC (Regolarità Contributiva)",
  DELEGA_POTERI_FIRMA: "Delega Poteri di Firma",
};

interface KybInfo {
  id: string;
  provider: string;
  mode: string;
  extraction: any;
  verification: any;
  createdAt: string;
}

export default function KycReviewPage() {
  const [documents, setDocuments] = useState<KycDocument[]>([]);
  const [kyb, setKyb] = useState<KybInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchDocs = async () => {
    try {
      const res = await fetch("/api/kyc");
      const data = await res.json();
      if (data.documents) setDocuments(data.documents);
      if (data.kyb) setKyb(data.kyb);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDocs();
  }, []);

  const getLevel1Docs = () => documents.filter(d => LEVEL1_TYPES.includes(d.tipo));
  const getLevel2Docs = () => documents.filter(d => LEVEL2_TYPES.includes(d.tipo));

  const level1Docs = getLevel1Docs();
  const level2Docs = getLevel2Docs();

  const level1Verified = level1Docs.filter((d) => d.status === "VERIFICATO").length;
  const level1Pending = level1Docs.filter((d) => d.status === "IN_ATTESA").length;
  const level1Rejected = level1Docs.filter((d) => d.status === "RIFIUTATO").length;
  const level1Complete = level1Docs.length > 0 && level1Pending === 0 && level1Rejected === 0;

  const level2Verified = level2Docs.filter((d) => d.status === "VERIFICATO").length;
  const level2Pending = level2Docs.filter((d) => d.status === "IN_ATTESA").length;
  const level2Rejected = level2Docs.filter((d) => d.status === "RIFIUTATO").length;
  const level2Complete = level2Docs.length > 0 && level2Pending === 0 && level2Rejected === 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-[var(--text)] flex items-center">
            <ShieldCheck className="w-6 h-6 mr-2.5 text-blue-400" /> Verifica Documenti KYC
          </h1>
          <p className="text-sm text-[var(--text-label)] mt-1">
            Livello 1 (SaaS Interno) attiva il gestionale flotta. Livello 2 (Borsa Carichi) abilita il Marketplace.
          </p>
        </div>
        {documents.length > 0 && (
          <div className="text-sm text-[var(--text-soft)] space-x-2">
            <span className="bg-emerald-950 text-emerald-300 border border-emerald-800/60 px-2.5 py-1 rounded-lg font-semibold">
              {level1Verified} L1 Verificati
            </span>
            <span className="bg-amber-950 text-amber-300 border border-amber-800/60 px-2.5 py-1 rounded-lg font-semibold">
              {level1Pending} L1 In Attesa
            </span>
            <span className="bg-emerald-950 text-emerald-300 border border-emerald-800/60 px-2.5 py-1 rounded-lg font-semibold">
              {level2Verified} L2 Verificati
            </span>
            <span className="bg-amber-950 text-amber-300 border border-amber-800/60 px-2.5 py-1 rounded-lg font-semibold">
              {level2Pending} L2 In Attesa
            </span>
          </div>
        )}
      </div>

      {level1Complete && (
        <div className="p-4 rounded-xl border border-emerald-800/60 bg-emerald-950/60 flex items-center space-x-3">
          <CheckCircle2 className="w-5 h-5 text-emerald-300" />
          <p className="text-sm text-emerald-200 font-semibold">
            Livello 1 (SaaS Interno) completato! Puoi ora accedere al gestionale flotta.
          </p>
        </div>
      )}

      {!level1Complete && (
        <div className="p-4 rounded-xl border border-amber-800/60 bg-amber-950/60 flex items-center space-x-3">
          <ShieldAlert className="w-5 h-5 text-amber-400" />
          <p className="text-sm text-amber-200">
            Completa il Livello 1 (2 documenti) per attivare il gestionale flotta.
          </p>
        </div>
      )}

      <div className="p-4 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-soft)] flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center space-x-3">
          <ShieldCheck className="w-5 h-5 text-[var(--text-label)]" />
          <div>
            <p className="font-semibold text-[var(--text)]">Livello 2: Borsa Carichi / Marketplace</p>
            <p className="text-xs text-[var(--text-label)]">
              6 documenti: Licenza Conto Terzi, Albo Trasportatori, Licenza REN, Polizza CMR, DURC, Delega Firma
            </p>
          </div>
        </div>
        <div className="flex items-center space-x-2">
          <span className={`text-xs font-semibold px-2.5 py-1 rounded-full border ${
            level2Complete ? "bg-emerald-950 text-emerald-300 border-emerald-800/60" :
            level2Pending > 0 ? "bg-amber-950 text-amber-300 border-amber-800/60" :
            "bg-[var(--surface-strong)] text-[var(--text-label)] border-[var(--surface-border)]"
          }`}>
            {level2Complete ? "Completo" : level2Pending > 0 ? "In Attesa" : "Da Caricare"}
          </span>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-sky-800/60 bg-sky-950/30 p-4 text-xs text-sky-100">
        <span>La verifica identità e azienda è gestita dal provider KYC. I pulsanti manuali sono disattivati.</span>
        <a href="/onboarding/verifica" className="font-semibold text-sky-300 hover:text-sky-200">
          Apri verifica
        </a>
      </div>

      {error && (
        <div className="p-3 bg-red-950/60 border border-red-800 text-red-200 text-xs rounded-xl">{error}</div>
      )}

      {/* KYB Zero-Form: estrazione automatica */}
      {kyb && (
        <div className="rounded-xl border border-[var(--surface-border)] bg-[var(--surface-soft)] p-5">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-xl bg-[var(--surface-soft)] border border-[var(--surface-border)] flex items-center justify-center text-[var(--brand)] flex-shrink-0">
                <ScanText className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-semibold text-[var(--text)] flex items-center space-x-2">
                  <Sparkles className="w-4 h-4 text-[var(--brand)]" />
                  <span>Compilazione automatica KYB (Zero-Form)</span>
                </p>
                <p className="text-xs text-[var(--text-label)] mt-0.5">
                  Estrazione del {new Date(kyb.createdAt).toLocaleDateString("it-IT")} · provider{" "}
                  <span className="font-mono text-[var(--brand)]">{kyb.provider}</span> · modalità{" "}
                  <span className="font-mono text-[var(--brand)]">{kyb.mode}</span>
                </p>
              </div>
            </div>
            {kyb.verification?.status && (
              <span className={`text-xs font-semibold rounded-full px-3 py-1 border ${
                kyb.verification.status === "ATTIVA"
                  ? "bg-emerald-950 text-emerald-300 border-emerald-800/60"
                  : kyb.verification.status === "NON_CONFIGURATO"
                  ? "bg-[var(--surface-strong)] text-[var(--text-soft)] border-[var(--surface-border)]"
                  : "bg-amber-950 text-amber-300 border-amber-800/60"
              }`}>
                {kyb.verification.status === "ATTIVA" ? "✓ Azienda ATTIVA" : kyb.verification.status === "NON_CONFIGURATO" ? "Verifica demo" : "Da confermare"}
              </span>
            )}
          </div>

          <div className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
            <div className="bg-[var(--surface-soft)] border border-[var(--surface-border)] rounded-xl p-3">
              <p className="text-[var(--text-label-soft)]   text-[11px]">Ragione Sociale</p>
              <p className="font-semibold text-[var(--text)] mt-1 truncate">{kyb.extraction?.ragione_sociale ?? "—"}</p>
            </div>
            <div className="bg-[var(--surface-soft)] border border-[var(--surface-border)] rounded-xl p-3">
              <p className="text-[var(--text-label-soft)]   text-[11px]">Partita IVA</p>
              <p className="font-mono font-semibold text-[var(--text)] mt-1 truncate">{kyb.extraction?.partita_iva ?? "—"}</p>
            </div>
            <div className="bg-[var(--surface-soft)] border border-[var(--surface-border)] rounded-xl p-3">
              <p className="text-[var(--text-label-soft)]   text-[11px]">Legale Rappresentante</p>
              <p className="font-semibold text-[var(--text)] mt-1 truncate">
                {kyb.extraction?.legale_rappresentante?.nome || kyb.extraction?.legale_rappresentante?.cognome
                  ? `${kyb.extraction.legale_rappresentante.nome ?? ""} ${kyb.extraction.legale_rappresentante.cognome ?? ""}`.trim()
                  : "—"}
              </p>
            </div>
            <div className="bg-[var(--surface-soft)] border border-[var(--surface-border)] rounded-xl p-3">
              <p className="text-[var(--text-label-soft)]   text-[11px]">Documenti rilevati</p>
              <p className="font-semibold text-[var(--text)] mt-1 truncate">
                {(kyb.extraction?.documenti_rilevati ?? []).map(String).join(", ") || "—"}
              </p>
            </div>
          </div>

          {kyb.verification?.status === "ATTIVA" && (
            <p className="mt-3 text-[11px] text-emerald-300 flex items-center space-x-1.5">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>
                Ragione sociale ufficiale: {kyb.verification.ragioneSocialeUfficiale ?? "n/d"}
                {kyb.verification.ragioneSocialeMatch != null && (kyb.verification.ragioneSocialeMatch ? " · corrispondenza OK" : " · ATTENZIONE: discrepanza")}
              </span>
            </p>
          )}
        </div>
      )}

      <div className="bg-[var(--surface)] border border-[var(--surface-border)] rounded-xl overflow-hidden ">
        {loading ? (
          <div className="p-12 text-center text-[var(--text-label)] flex items-center justify-center space-x-2">
            <Loader2 className="w-5 h-5 animate-spin" />
            <span>Caricamento documenti KYC...</span>
          </div>
        ) : documents.length === 0 ? (
          <div className="p-12 text-center text-[var(--text-label-soft)]">
            Nessun documento KYC caricato. La documentazione verrà richiesta in fase di registrazione.
          </div>
        ) : (
          <div className="divide-y divide-[var(--surface-border)]">
            {/* Level 1 Section */}
            <div className="p-4 bg-[var(--surface-soft)] border-b border-[var(--surface-border)]">
              <h3 className="font-semibold text-[var(--text)] flex items-center space-x-2">
                <ShieldCheck className="w-5 h-5 text-blue-400" />
                <span>Livello 1: SaaS Interno (Gestionale Flotta)</span>
                <span className={`text-xs font-semibold px-2 py-1 rounded ${level1Complete ? "bg-emerald-950 text-emerald-300" : "bg-amber-950 text-amber-300"}`}>
                  {level1Complete ? "Completo" : "In Corso"}
                </span>
              </h3>
            </div>
            {level1Docs.map((doc) => (
              <div key={doc.id} className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-[var(--surface-soft)] transition">
                <div className="flex items-start space-x-4 min-w-0">
                  <div className="w-10 h-10 bg-blue-950/80 border border-blue-800/60 rounded-xl flex items-center justify-center text-blue-400 flex-shrink-0">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-semibold text-[var(--text)]">{TIPO_LABELS[doc.tipo] || label(doc.tipo)}</p>
                    <p className="text-xs font-mono text-[var(--text-label)] mt-0.5 truncate max-w-sm">{fileNameLabel(doc.fileName)}</p>
                    <p className="text-[11px] text-[var(--text-label-soft)] mt-0.5">
                      Caricato il {new Date(doc.createdAt).toLocaleDateString("it-IT")}
                    </p>
                  </div>
                </div>
                <div className="flex items-center space-x-2 flex-shrink-0">
                  <span className={`text-xs font-semibold px-3 py-1 rounded-full border ${STATUS_STYLES[doc.status]}`}>{label(doc.status)}</span>
                  <a href={doc.fileUrl} target="_blank" rel="noreferrer" className="text-blue-300 hover:text-blue-200 bg-blue-950/40 border border-blue-800/60 p-2 rounded-lg transition" title="Apri documento"><ExternalLink className="w-4 h-4" /></a>
                  {doc.status === "IN_ATTESA" && (
                    <span className="text-[11px] font-semibold text-[var(--text-label-soft)]">In verifica</span>
                  )}
                </div>
              </div>
            ))}

            {/* Level 2 Section */}
            <div className="p-4 bg-[var(--surface-soft)] border-b border-[var(--surface-border)]">
              <h3 className="font-semibold text-[var(--text)] flex items-center space-x-2">
                <ShieldCheck className="w-5 h-5 text-[var(--text-label)]" />
                <span>Livello 2: Borsa Carichi / Marketplace</span>
                <span className={`text-xs font-semibold px-2 py-1 rounded ${level2Complete ? "bg-emerald-950 text-emerald-300" : level2Pending > 0 ? "bg-amber-950 text-amber-300" : "bg-[var(--surface-strong)] text-[var(--text-label)]"}`}>
                  {level2Complete ? "Completo" : level2Pending > 0 ? "In Attesa" : "Da Caricare"}
                </span>
              </h3>
            </div>
            {level2Docs.map((doc) => (
              <div key={doc.id} className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-[var(--surface-soft)] transition">
                <div className="flex items-start space-x-4 min-w-0">
                  <div className="w-10 h-10 bg-[var(--surface-soft)] border border-[var(--surface-border)] rounded-xl flex items-center justify-center text-[var(--text-label)] flex-shrink-0">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-semibold text-[var(--text)]">{TIPO_LABELS[doc.tipo] || label(doc.tipo)}</p>
                    <p className="text-xs font-mono text-[var(--text-label)] mt-0.5 truncate max-w-sm">{fileNameLabel(doc.fileName)}</p>
                    <p className="text-[11px] text-[var(--text-label-soft)] mt-0.5">
                      Caricato il {new Date(doc.createdAt).toLocaleDateString("it-IT")}
                    </p>
                  </div>
                </div>
                <div className="flex items-center space-x-2 flex-shrink-0">
                  <span className={`text-xs font-semibold px-3 py-1 rounded-full border ${STATUS_STYLES[doc.status]}`}>{label(doc.status)}</span>
                  <a href={doc.fileUrl} target="_blank" rel="noreferrer" className="text-blue-300 hover:text-blue-200 bg-blue-950/40 border border-blue-800/60 p-2 rounded-lg transition" title="Apri documento"><ExternalLink className="w-4 h-4" /></a>
                  {doc.status === "IN_ATTESA" && (
                    <span className="text-[11px] font-semibold text-[var(--text-label-soft)]">In verifica</span>
                  )}
                </div>
              </div>
            ))}

            {level2Docs.length === 0 && (
              <div className="p-12 text-center text-[var(--text-label-soft)]">
                <p>Nessun documento Livello 2 caricato.</p>
                <p className="text-xs text-[var(--text-label)] mt-2">Carica i 6 documenti richiesti per abilitare la Borsa Carichi.</p>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="flex justify-end">
        <button
          onClick={fetchDocs}
          className="flex items-center space-x-1.5 text-xs text-[var(--text-label)] hover:text-white transition"
        >
          <RefreshCcw className="w-3.5 h-3.5" />
          <span>Aggiorna</span>
        </button>
      </div>
    </div>
  );
}