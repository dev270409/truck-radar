/**
 * Dati dell'esempio di piano di carico usato dalla landing.
 * Stessa struttura del piano di carico reale: colli, metri lineari,
 * peso, volume, fragile e baricentro.
 */

export type LoadKind = "pallet" | "crate" | "bag" | "roll";

export interface LoadCargo {
  id: string;
  length: number;
  width: number;
  height: number;
  weight: number;
  kind: LoadKind;
  fragile?: boolean;
}

export const TRAILER_LENGTH = 7.5;
export const TRAILER_WIDTH = 2.45;
export const TRAILER_PAYLOAD = 24000;
export const TRAILER_START_X = -3.7;

export const LOAD_CARGO: LoadCargo[] = [
  { id: "p1", length: 1.2, width: 1.9, height: 1.6, weight: 1150, kind: "pallet" },
  { id: "c1", length: 0.8, width: 1.7, height: 1.2, weight: 620, kind: "crate" },
  { id: "b1", length: 1.2, width: 2.0, height: 2.05, weight: 880, kind: "bag", fragile: true },
  { id: "p2", length: 1.0, width: 1.9, height: 1.5, weight: 1050, kind: "pallet" },
  { id: "r1", length: 0.7, width: 1.4, height: 1.35, weight: 480, kind: "roll" },
  { id: "c2", length: 1.0, width: 1.9, height: 1.4, weight: 980, kind: "crate" },
  { id: "b2", length: 0.9, width: 2.0, height: 1.85, weight: 760, kind: "bag" },
];

export interface PlacedCargo extends LoadCargo {
  x: number;
}

let cursor = TRAILER_START_X;
export const LOAD_ITEMS: PlacedCargo[] = LOAD_CARGO.map((item) => {
  const x = cursor;
  cursor += item.length;
  return { ...item, x };
});

const totalWeight = LOAD_CARGO.reduce((sum, item) => sum + item.weight, 0);
const totalVolume = LOAD_CARGO.reduce(
  (sum, item) => sum + item.length * item.width * item.height + 0.12 * item.length * item.width,
  0
);
const usedLength = LOAD_CARGO.reduce((sum, item) => sum + item.length, 0);
const baricenter =
  LOAD_ITEMS.reduce((sum, item) => sum + item.weight * (item.x + item.length / 2), 0) / totalWeight -
  TRAILER_START_X;

export const LOAD_TOTALS = {
  usedLength: Math.round(usedLength * 100) / 100,
  freeLength: Math.round((TRAILER_LENGTH - usedLength) * 100) / 100,
  totalWeight,
  totalVolume: Math.round(totalVolume * 10) / 10,
  baricenter: Math.round(baricenter * 10) / 10,
};
