import type { CardFrame } from "./shared/pokemon";

/** Rarezas del sobre diario y probabilidades públicas (suman 100). */
export const PACK_ODDS = [
  { id: "common", weight: 55, frame: "classic-holo", stars: 1, label: "Común", labelEn: "Common" },
  {
    id: "rare",
    weight: 25,
    frame: "illustration-rare",
    stars: 2,
    label: "Rara",
    labelEn: "Rare",
  },
  { id: "epic", weight: 15, frame: "special-art", stars: 3, label: "Épica", labelEn: "Epic" },
  {
    id: "legendary",
    weight: 5,
    frame: "gold-secret",
    stars: 4,
    label: "Legendaria",
    labelEn: "Legendary",
  },
] as const satisfies ReadonlyArray<{
  id: string;
  weight: number;
  frame: CardFrame;
  stars: number;
  label: string;
  labelEn: string;
}>;

export type PackTierId = (typeof PACK_ODDS)[number]["id"];
export type PackTier = (typeof PACK_ODDS)[number];

export const PACK_TOTAL_WEIGHT = PACK_ODDS.reduce((sum, odd) => sum + odd.weight, 0);

/** Dado de 0 a 9999 → rareza según las probabilidades públicas. */
export function pickPackTier(roll: number): PackTierId {
  const normalized = ((Math.floor(roll) % 10000) + 10000) % 10000;
  // El dado va de 0 a 9999; los pesos son porcentajes sobre 100.
  const scaled = (normalized / 10000) * PACK_TOTAL_WEIGHT;
  let cumulative = 0;
  for (const odd of PACK_ODDS) {
    cumulative += odd.weight;
    if (scaled < cumulative) return odd.id;
  }
  return "common";
}

export function packTierById(id: string): PackTier {
  return PACK_ODDS.find((odd) => odd.id === id) ?? PACK_ODDS[0];
}

/** Tabla de probabilidades lista para la API (porcentajes exactos). */
export function packOddsTable(): Array<{
  id: PackTierId;
  frame: CardFrame;
  stars: number;
  weight: number;
  percent: number;
}> {
  return PACK_ODDS.map((odd) => ({
    id: odd.id,
    frame: odd.frame,
    stars: odd.stars,
    weight: odd.weight,
    percent: Math.round((odd.weight / PACK_TOTAL_WEIGHT) * 1000) / 10,
  }));
}

/** Clave de día UTC usada para permitir un sobre por jornada. */
export function packDateKey(date: Date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

/** Momento en que se renueva el sobre (medianoche UTC). */
export function packResetAt(date: Date = new Date()): string {
  const next = new Date(date);
  next.setUTCHours(24, 0, 0, 0);
  return next.toISOString();
}
