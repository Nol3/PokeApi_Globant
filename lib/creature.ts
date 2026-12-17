import {
  FRAME_META,
  POKEMON_TYPES,
  TYPE_THEMES,
  WEAKNESS_MAP,
  type CardFrame,
  type CreatureStyle,
  type PokemonType,
} from "./shared/pokemon";
import type { Creature, CreatureMove } from "./shared/types";
import { stableSeed } from "./prompt";

export interface CreatureInput {
  name: string;
  description: string;
  type: PokemonType;
  style: CreatureStyle;
  frame: CardFrame;
  /** Sal distinto para generar una nueva tirada determinista de la misma criatura. */
  salt?: number;
}

/** PRNG determinista mulberry32 (mismo seed → misma criatura siempre). */
export function createRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pick<T>(rng: () => number, list: readonly T[]): T {
  return list[Math.floor(rng() * list.length) % list.length];
}

function roundTo(value: number, step: number): number {
  return Math.round(value / step) * step;
}

const ABILITY_TEMPLATES = [
  "Al entrar en combate, rodea al rival de {cue} y reduce su ataque.",
  "Si recibe daño, responde con {cue} que empuja al rival a la banca.",
  "Mientras esté en juego, tus criaturas de tipo {type} reciben 20 puntos menos de daño.",
];

const FLAVOR_TEMPLATES = [
  "Dicen que {name} deja {flavor} allá por donde pasa.",
  "Los exploradores juran haber visto a {name} rodeado de {flavor}.",
  "Solo los más pacientes logran ver a {name} entre {flavor}.",
];

/**
 * Genera la ficha completa de la criatura (HP, habilidad, ataques, debilidad,
 * flavor…) de forma determinista a partir de los datos del formulario.
 */
export function generateCreature(input: CreatureInput): Creature {
  const rng = createRng(
    stableSeed(
      input.name.toLowerCase(),
      input.description,
      input.type,
      input.style,
      input.frame,
      ...(input.salt ? [String(input.salt)] : []),
    ),
  );
  const theme = TYPE_THEMES[input.type];
  const frame = FRAME_META[input.frame];

  const hp = roundTo(frame.hpRange[0] + rng() * (frame.hpRange[1] - frame.hpRange[0]), 10);
  const category = pick(rng, theme.categories);
  const heightM = Math.round((0.3 + rng() * 2.2) * 10) / 10;
  const weightKg = Math.round((2 + rng() * 118) * 10) / 10;
  const dexNumber = 1 + Math.floor(rng() * 899);

  const abilityName = pick(rng, theme.abilities);
  const abilityTemplate = pick(rng, ABILITY_TEMPLATES);
  const abilityDescription = abilityTemplate
    .replace("{cue}", theme.moveCue)
    .replace("{type}", theme.label);

  const movePool = [...theme.moves];
  const firstIndex = Math.floor(rng() * movePool.length);
  const firstMoveName = movePool.splice(firstIndex, 1)[0];
  const secondMoveName = pick(rng, movePool);

  const firstCost = 1 + (rng() > 0.55 ? 1 : 0);
  const secondCost = Math.max(firstCost, 2 + (rng() > 0.5 ? 1 : 0));

  const moves: [CreatureMove, CreatureMove] = [
    {
      name: firstMoveName,
      cost: firstCost,
      damage: 20 + roundTo(rng() * 50, 10),
      description: `${input.name} se lanza con ${theme.moveCue} y no da respiro al rival.`,
    },
    {
      name: secondMoveName,
      cost: secondCost,
      damage: 90 + roundTo(rng() * 90, 10),
      description: `Libera ${theme.moveCue} y arrasa el terreno sin dar tregua.`,
    },
  ];

  const flavor = pick(rng, FLAVOR_TEMPLATES)
    .replaceAll("{name}", input.name)
    .replace("{flavor}", theme.flavor);

  return {
    dexNumber,
    hp,
    category,
    heightM,
    weightKg,
    ability: { name: abilityName, description: abilityDescription },
    moves,
    weakness: { type: WEAKNESS_MAP[input.type], multiplier: "×2" },
    retreat: 1 + Math.floor(rng() * 3),
    flavor,
    rarity: { label: frame.rarityLabel, stars: frame.stars },
    setCode: `PFX ${String(dexNumber).padStart(3, "0")}/198`,
  };
}

/** Lista ordenada de tipos para pintar selectores sin depender del orden del objeto. */
export const ORDERED_TYPES: readonly PokemonType[] = POKEMON_TYPES;
