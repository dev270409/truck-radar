import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  CreditCard,
  FileText,
  Fuel,
  Gauge,
  LayoutDashboard,
  Paperclip,
  Route,
  Truck,
  Users,
} from "lucide-react";

/**
 * Anteprima statica della console: rendiconto importato, righe estratte,
 * viaggio da confermare e documenti collegati. È un'immagine del prodotto,
 * non una funzione interattiva: dati di esempio, nessun dato reale.
 */
export function ProductPreview() {
  const rows = [
    {
      code: "T-2481",
      route: "Imola → Valsamoggia",
      account: "FLAY",
      price: "230",
      state: "Abbinato",
      chip: "chip-success",
      selected: true,
    },
    {
      code: "T-2482",
      route: "Calderara → Gualtieri",
      account: "Rhenus",
      price: "270",
      state: "Da verificare",
      chip: "chip-warning",
      selected: false,
    },
    {
      code: "T-2483",
      route: "Interporto → Cazzago",
      account: "Coop San Giorgio",
      price: "320",
      state: "Assegnato",
      chip: "chip-brand",
      selected: false,
    },
  ];

  return (
    <section id="prodotto" aria-labelledby="prodotto-title" className="scroll-mt-20 py-16 lg:py-24">
      <div className="wrap">
        <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr] lg:items-end lg:gap-12">
          <div className="max-w-xl">
            <p className="ops-eyebrow">Dentro Truck Radar</p>
            <h2
              id="prodotto-title"
              className="ops-title mt-3 text-balance text-3xl md:text-4xl"
            >
              Il rendiconto non resta un PDF.
            </h2>
            <p className="ops-subtitle mt-4">
              Le righe diventano viaggi, i viaggi si collegano a mezzo, autista e
              documenti. Quello che non torna resta in evidenza: non viene
              nascosto in un totale.
            </p>
          </div>

          <dl className="grid grid-cols-3 gap-3 text-sm">
            {[
              ["3", "righe estratte"],
              ["1", "da verificare"],
              ["4", "documenti collegati"],
            ].map(([value, label]) => (
              <div
                key={label}
                className="border-l pl-3"
                style={{ borderColor: "var(--surface-border)" }}
              >
                <dt className="ops-label">{label}</dt>
                <dd
                  className="font-display mt-1 text-2xl font-semibold tabular-nums"
                  style={{ color: "var(--text)" }}
                >
                  {value}
                </dd>
              </div>
            ))}
          </dl>
        </div>

        <div
          data-theme="dark"
          className="mt-10 overflow-hidden rounded-[18px] border"
          style={{
            background: "var(--bg-grad-a)",
            borderColor: "var(--surface-border)",
            boxShadow: "var(--surface-shadow)",
          }}
          role="img"
          aria-label="Anteprima della console Truck Radar: un rendiconto importato con tre righe, una riga da verificare e un viaggio da confermare con documento di trasporto, pedaggio e carburante collegati"
        >
          <div aria-hidden="true">
            {/* Barra superiore */}
            <div
              className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3"
              style={{ borderColor: "var(--surface-border)", background: "var(--surface)" }}
            >
              <div className="flex items-center gap-2.5">
                <span
                  className="grid h-6 w-6 place-items-center rounded-[7px]"
                  style={{ background: "var(--brand)", color: "var(--bg-grad-a)" }}
                >
                  <Truck className="h-3.5 w-3.5" />
                </span>
                <span className="font-display text-[13px] font-semibold" style={{ color: "var(--text)" }}>
                  Truck Radar
                </span>
                <span className="font-mono text-[10px]" style={{ color: "var(--text-label-soft)" }}>
                  console operativa
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-[11px]" style={{ color: "var(--text-label)" }}>
                  Ottobre 2026
                </span>
                <span className="chip chip-brand">Esempio</span>
              </div>
            </div>

            <div className="grid md:grid-cols-[180px_1fr]">
              {/* Rail laterale */}
              <div
                className="hidden flex-col gap-0.5 border-r p-3 md:flex"
                style={{ borderColor: "var(--surface-border)" }}
              >
                {[
                  { icon: LayoutDashboard, label: "Panoramica" },
                  { icon: Route, label: "Viaggi", active: true },
                  { icon: Truck, label: "Mezzi" },
                  { icon: Users, label: "Autisti" },
                  { icon: Fuel, label: "Carburante" },
                ].map(({ icon: Icon, label, active }) => (
                  <span
                    key={label}
                    className="flex items-center gap-2 rounded-[7px] px-2 py-1.5 text-[12px]"
                    style={{
                      background: active ? "var(--surface-soft)" : "transparent",
                      color: active ? "var(--text)" : "var(--text-label)",
                    }}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {label}
                  </span>
                ))}
                <span
                  className="mt-4 border-t pt-3 text-[10px]"
                  style={{ borderColor: "var(--surface-border)", color: "var(--text-label-soft)" }}
                >
                  Dati di esempio
                </span>
              </div>

              {/* Contenuto */}
              <div className="min-w-0 p-4 md:p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="ops-label">Rendiconto ottobre</p>
                    <p className="font-display text-[15px] font-semibold" style={{ color: "var(--text)" }}>
                      3 righe estratte
                    </p>
                  </div>
                  <span className="flex items-center gap-1.5 text-[11px]" style={{ color: "var(--text-label)" }}>
                    <FileText className="h-3.5 w-3.5" />
                    PDF importato
                  </span>
                </div>

                <div className="mt-4 grid gap-4 lg:grid-cols-[1.15fr_0.85fr]">
                  {/* Righe del rendiconto */}
                  <div className="space-y-2">
                    {rows.map((row) => (
                      <div
                        key={row.code}
                        className="rounded-[9px] border px-3 py-2.5"
                        style={{
                          borderColor: row.selected ? "var(--accent)" : "var(--surface-border)",
                          background: row.selected
                            ? "color-mix(in oklab, var(--accent) 7%, var(--surface))"
                            : "var(--surface)",
                        }}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="truncate text-[12px] font-medium" style={{ color: "var(--text)" }}>
                              {row.route}
                            </p>
                            <p className="mt-0.5 font-mono text-[10px]" style={{ color: "var(--text-label-soft)" }}>
                              {row.code} · {row.account}
                            </p>
                          </div>
                          <span className="shrink-0 font-mono text-[12px] font-semibold tabular-nums" style={{ color: "var(--text)" }}>
                            € {row.price}
                          </span>
                        </div>
                        <div className="mt-2 flex items-center justify-between gap-2">
                          <span className={`chip ${row.chip}`}>{row.state}</span>
                          {row.selected && (
                            <span className="flex items-center gap-1 text-[10px]" style={{ color: "var(--accent)" }}>
                              <Paperclip className="h-3 w-3" />
                              1 DDT
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Dettaglio viaggio */}
                  <div
                    className="rounded-[10px] border p-3.5"
                    style={{ borderColor: "var(--surface-border)", background: "var(--surface)" }}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="ops-label">Viaggio</p>
                        <p className="font-display text-[14px] font-semibold" style={{ color: "var(--text)" }}>
                          T-2481
                        </p>
                      </div>
                      <span className="chip chip-warning">Da confermare</span>
                    </div>

                    <div className="mt-3 space-y-2.5">
                      <div className="flex gap-2.5">
                        <span className="mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full border" style={{ borderColor: "var(--accent)", color: "var(--accent)" }}>
                          <span className="h-1.5 w-1.5 rounded-full" style={{ background: "currentColor" }} />
                        </span>
                        <div className="min-w-0">
                          <p className="text-[11px] font-medium" style={{ color: "var(--text)" }}>Ritiro 08:30</p>
                          <p className="text-[10px]" style={{ color: "var(--text-label)" }}>Imola · FLAY</p>
                        </div>
                      </div>
                      <div className="ml-[7px] h-4 border-l" style={{ borderColor: "var(--surface-border)" }} />
                      <div className="flex gap-2.5">
                        <span className="mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full border" style={{ borderColor: "var(--surface-border)", color: "var(--text-label)" }}>
                          <span className="h-1.5 w-1.5 rounded-full" style={{ background: "currentColor" }} />
                        </span>
                        <div className="min-w-0">
                          <p className="text-[11px] font-medium" style={{ color: "var(--text)" }}>Consegna entro 12:00</p>
                          <p className="text-[10px]" style={{ color: "var(--text-label)" }}>Valsamoggia</p>
                        </div>
                      </div>
                    </div>

                    <dl className="mt-3 grid grid-cols-2 gap-2 border-t pt-3 text-[10px]" style={{ borderColor: "var(--surface-border)" }}>
                      <div>
                        <dt style={{ color: "var(--text-label-soft)" }}>Mezzo</dt>
                        <dd className="mt-0.5 font-mono text-[11px]" style={{ color: "var(--text)" }}>AB 123 CD</dd>
                      </div>
                      <div>
                        <dt style={{ color: "var(--text-label-soft)" }}>Autista</dt>
                        <dd className="mt-0.5 text-[11px]" style={{ color: "var(--text)" }}>Marco R.</dd>
                      </div>
                    </dl>

                    <div className="mt-3 flex flex-wrap gap-1.5">
                      <span className="chip chip-success">
                        <FileText className="h-3 w-3" /> DDT
                      </span>
                      <span className="chip chip-warning">
                        <CreditCard className="h-3 w-3" /> Pedaggio
                      </span>
                      <span className="chip chip-success">
                        <Fuel className="h-3 w-3" /> Carburante
                      </span>
                    </div>

                    <span
                      className="ops-btn ops-btn--sm mt-3 w-full"
                      style={{ background: "var(--accent)", color: "var(--bg-grad-a)" }}
                    >
                      Conferma viaggio <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                    <p className="mt-1.5 text-center text-[9px]" style={{ color: "var(--text-label-soft)" }}>
                      Tieni premuto per confermare
                    </p>
                  </div>
                </div>

                <div
                  className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t pt-3 text-[10px]"
                  style={{ borderColor: "var(--surface-border)", color: "var(--text-label-soft)" }}
                >
                  <span className="flex items-center gap-1.5">
                    <CheckCircle2 className="h-3 w-3" style={{ color: "var(--success)" }} />
                    2 righe abbinate · 1 da verificare
                  </span>
                  <span className="flex items-center gap-1.5">
                    <AlertCircle className="h-3 w-3" style={{ color: "var(--warning)" }} />
                    Totali non ancora confermati
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Gauge className="h-3 w-3" />
                    km e costi restano separati
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <p className="mt-3 text-xs" style={{ color: "var(--text-label)" }}>
          Esempio dimostrativo con dati di esempio. Nessun dato aziendale reale.
        </p>
      </div>
    </section>
  );
}
