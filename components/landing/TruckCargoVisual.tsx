"use client";

import { useEffect, useRef } from "react";
import { motion } from "motion/react";

/**
 * Prospetto tecnico del piano di carico: bilico visto di lato, colli
 * proporzionati ai metri lineari, righello e spazio libero tratteggiato.
 * Un solo ingresso all'avvio, niente ciclo continuo.
 */

type CargoType = "pallet" | "crate" | "bag" | "roll";

interface CargoItem {
  id: string;
  meters: number;
  height: number;
  type: CargoType;
}

const ITEMS: CargoItem[] = [
  { id: "p1", meters: 1.2, height: 50, type: "pallet" },
  { id: "c1", meters: 0.8, height: 38, type: "crate" },
  { id: "b1", meters: 1.2, height: 62, type: "bag" },
  { id: "p2", meters: 1.0, height: 46, type: "pallet" },
  { id: "r1", meters: 0.7, height: 30, type: "roll" },
  { id: "c2", meters: 1.0, height: 42, type: "crate" },
  { id: "b2", meters: 0.9, height: 58, type: "bag" },
];

const MAX_METERS = 7.5;
const TOTAL_METERS = ITEMS.reduce((sum, item) => sum + item.meters, 0);
const TRAILER_X = 18;
const TRAILER_Y = 30;
const TRAILER_W = 360;
const TRAILER_H = 104;
const FLOOR_Y = TRAILER_Y + TRAILER_H - 8;
const SCALE = TRAILER_W / MAX_METERS;
const START_X = TRAILER_X + 2;
const CAB_X = TRAILER_X + TRAILER_W + 10;
const CAB_W = 58;
const VIEW_W = CAB_X + CAB_W + 10;
const VIEW_H = 176;
const GROUND_Y = 144;
const RULER_Y = 154;

// Linee tecniche del disegno: più leggibili di una hairline da interfaccia.
const LINE = "color-mix(in oklab, var(--text) 22%, transparent)";
const PATTERN = "color-mix(in oklab, var(--text) 14%, transparent)";

function CargoShape({ item, x }: { item: CargoItem; x: number }) {
  const { type, meters, height } = item;
  const w = meters * SCALE - 2;
  const y = FLOOR_Y - height;

  return (
    <g className="cargo-rise" style={{ animationDelay: `${0.08 + x / 900}s` }}>
      {type === "bag" ? (
        <path
          d={`M ${x} ${y + height} L ${x} ${y + 10} Q ${x} ${y} ${x + w / 2} ${y} Q ${x + w} ${y} ${x + w} ${y + 10} L ${x + w} ${y + height} Z`}
          fill="var(--surface-strong)"
          stroke={LINE}
          strokeWidth="1"
        />
      ) : (
        <rect
          x={x}
          y={y}
          width={w}
          height={height}
          rx={3}
          fill="var(--surface-strong)"
          stroke={LINE}
          strokeWidth="1"
        />
      )}

      {type === "pallet" && (
        <>
          <line x1={x + 4} y1={y + height - 9} x2={x + w - 4} y2={y + height - 9} stroke={PATTERN} />
          <line x1={x + 4} y1={y + height - 15} x2={x + w - 4} y2={y + height - 15} stroke={PATTERN} />
          <line x1={x + 4} y1={y + height - 21} x2={x + w - 4} y2={y + height - 21} stroke={PATTERN} />
        </>
      )}

      {type === "crate" && (
        <>
          <line x1={x + 5} y1={y + 5} x2={x + w - 5} y2={y + height - 5} stroke={PATTERN} />
          <line x1={x + 5} y1={y + height - 5} x2={x + w - 5} y2={y + 5} stroke={PATTERN} />
        </>
      )}

      {type === "bag" && (
        <>
          <line x1={x + w * 0.32} y1={y} x2={x + w * 0.32} y2={y - 5} stroke={PATTERN} strokeWidth="1.5" />
          <line x1={x + w * 0.68} y1={y} x2={x + w * 0.68} y2={y - 5} stroke={PATTERN} strokeWidth="1.5" />
        </>
      )}

      {type === "roll" && (
        <>
          <circle cx={x + w / 2} cy={y + height / 2} r={Math.min(w, height) / 3} fill="none" stroke={PATTERN} />
          <circle cx={x + w / 2} cy={y + height / 2} r={1.5} fill={PATTERN} />
        </>
      )}
    </g>
  );
}

export function TruckCargoVisual() {
  const cabRef = useRef<SVGGElement>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let alive = true;

    import("animejs").then(({ animate }) => {
      if (!alive || !cabRef.current || typeof animate !== "function") return;
      animate(cabRef.current, {
        translateX: [14, 0],
        duration: 650,
        ease: "outCubic",
      });
    }).catch(() => {});

    return () => {
      alive = false;
    };
  }, []);

  const placed = ITEMS.map((item, index) => ({
    item,
    x: START_X + ITEMS.slice(0, index).reduce((sum, previous) => sum + previous.meters * SCALE, 0),
  }));

  const filledWidth = TOTAL_METERS * SCALE;
  const freeWidth = Math.max((MAX_METERS - TOTAL_METERS) * SCALE, 0);

  return (
    <div
      className="relative w-full min-w-0"
      role="img"
      aria-label={`Piano di carico di un bilico: ${TOTAL_METERS.toFixed(1).replace(".", ",")} metri lineari occupati su ${String(MAX_METERS).replace(".", ",")}, con spazio per 0,7 metri lineari`}
    >
      <svg viewBox={`0 0 ${VIEW_W} ${VIEW_H}`} className="block w-full max-w-full" aria-hidden="true">
        {/* Suolo */}
        <line x1="8" y1={GROUND_Y} x2={VIEW_W - 8} y2={GROUND_Y} stroke={LINE} strokeWidth="1" opacity="0.7" />

        {/* Rimorchio */}
        <rect
          x={TRAILER_X}
          y={TRAILER_Y}
          width={TRAILER_W}
          height={TRAILER_H}
          rx="4"
          fill="var(--surface-soft)"
          stroke={LINE}
          strokeWidth="1"
        />
        <line x1={TRAILER_X + 2} y1={TRAILER_Y + 4} x2={TRAILER_X + TRAILER_W - 2} y2={TRAILER_Y + 4} stroke={LINE} opacity="0.55" />
        <line x1={TRAILER_X + 4} y1={TRAILER_Y + 10} x2={TRAILER_X + 4} y2={TRAILER_Y + TRAILER_H - 10} stroke={LINE} opacity="0.7" />

        {/* Colli proporzionati ai metri lineari */}
        {placed.map(({ item, x }) => (
          <CargoShape key={item.id} item={item} x={x} />
        ))}

        {/* Spazio libero */}
        {freeWidth > 0 && (
          <g>
            <rect
              x={START_X + filledWidth}
              y={TRAILER_Y + 10}
              width={freeWidth - 4}
              height={TRAILER_H - 20}
              rx="2"
              fill="none"
              stroke={LINE}
              strokeDasharray="3 4"
            />
            <text
              x={START_X + filledWidth + (freeWidth - 4) / 2}
              y={FLOOR_Y - 8}
              textAnchor="middle"
              fontSize="9"
              fill="var(--text-label)"
              fontFamily="var(--font-jetbrains), monospace"
            >
              0,7
            </text>
          </g>
        )}

        {/* Cabina e ruote anteriori: entrano con Anime.js */}
        <g ref={cabRef}>
          <path
            d={`M ${CAB_X} ${FLOOR_Y} L ${CAB_X} ${TRAILER_Y + 30} Q ${CAB_X} ${TRAILER_Y + 18} ${CAB_X + 15} ${TRAILER_Y + 16} L ${CAB_X + 34} ${TRAILER_Y + 16} L ${CAB_X + CAB_W} ${TRAILER_Y + 38} L ${CAB_X + CAB_W} ${FLOOR_Y} Z`}
            fill="var(--surface-strong)"
            stroke={LINE}
            strokeWidth="1"
          />
          <path
            d={`M ${CAB_X + 7} ${TRAILER_Y + 30} L ${CAB_X + 7} ${TRAILER_Y + 24} Q ${CAB_X + 7} ${TRAILER_Y + 20} ${CAB_X + 18} ${TRAILER_Y + 19} L ${CAB_X + 29} ${TRAILER_Y + 19} L ${CAB_X + 38} ${TRAILER_Y + 30} Z`}
            fill="var(--surface-soft)"
            stroke={LINE}
          />
          <circle cx={CAB_X + 16} cy={FLOOR_Y + 10} r="8" fill="var(--surface-strong)" stroke={LINE} />
          <circle cx={CAB_X + 42} cy={FLOOR_Y + 10} r="8" fill="var(--surface-strong)" stroke={LINE} />
          <circle cx={CAB_X + 16} cy={FLOOR_Y + 10} r="2.5" fill="var(--surface-soft)" />
          <circle cx={CAB_X + 42} cy={FLOOR_Y + 10} r="2.5" fill="var(--surface-soft)" />
        </g>

        {/* Ruote rimorchio */}
        <circle cx={TRAILER_X + 58} cy={FLOOR_Y + 10} r="8" fill="var(--surface-strong)" stroke={LINE} />
        <circle cx={TRAILER_X + 58} cy={FLOOR_Y + 10} r="2.5" fill="var(--surface-soft)" />
        <circle cx={TRAILER_X + 90} cy={FLOOR_Y + 10} r="8" fill="var(--surface-strong)" stroke={LINE} />
        <circle cx={TRAILER_X + 90} cy={FLOOR_Y + 10} r="2.5" fill="var(--surface-soft)" />

        {/* Righello metri lineari */}
        <rect x={TRAILER_X} y={RULER_Y} width={TRAILER_W} height="3" rx="1.5" fill="var(--surface-border)" />
        <motion.rect
          x={TRAILER_X}
          y={RULER_Y}
          height="3"
          rx="1.5"
          fill="var(--accent)"
          initial={{ width: 0 }}
          animate={{ width: filledWidth }}
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1], delay: 0.25 }}
        />
        {[0, 2, 4, 6, 7.5].map((meter) => {
          const x = TRAILER_X + meter * SCALE;
          return (
            <g key={meter}>
              <line x1={x} y1={RULER_Y + 6} x2={x} y2={RULER_Y + 10} stroke={LINE} />
              <text
                x={x}
                y={RULER_Y + 20}
                textAnchor={meter === 0 ? "start" : meter === 7.5 ? "end" : "middle"}
                fontSize="9"
                fill="var(--text-label)"
                fontFamily="var(--font-jetbrains), monospace"
              >
                {String(meter).replace(".", ",")}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
