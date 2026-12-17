import {
  FRAME_META,
  STYLE_META,
  TYPE_THEMES,
  type CardFrame,
  type CreatureStyle,
  type PokemonType,
} from "./shared/pokemon";
import { cleanText } from "./validation";

export interface CreaturePromptInput {
  name: string;
  description: string;
  type: PokemonType;
  style: CreatureStyle;
  frame: CardFrame;
}

/**
 * Nombres de personajes con marca registrada que, si aparecen en la
 * descripción, se sustituyen por una indicación genérica para pedir una
 * criatura original y no una copia.
 */
const IP_TERMS =
  /\b(pok[eé]mon|pikachu|charizard|bulbasaur|squirtle|charmander|eevee|mewtwo|mew|snorlax|gengar|lucario|greninja|gardevoir|umbreon|dragonite|psyduck|jigglypuff|piplup|totodile|chikorita|cyndaquil|rayquaza|garchomp|blaziken|mimikyu|toxi[cx]rem|mew|zamazenta|zacian|koraidon|miraidon)\b/gi;

export function stripTrademarkTerms(input: string): string {
  return cleanText(input).replace(IP_TERMS, "original fantasy creature");
}

/** Descriptores visuales en inglés por tipo (los modelos de imagen rinden mejor). */
const PROMPT_TYPE_EN: Record<
  PokemonType,
  { label: string; cues: string; environment: string }
> = {
  normal: { label: "Normal", cues: "soft fur, balanced shapes and an honest expression", environment: "serene meadow at sunset with tall grass" },
  fire: { label: "Fire", cues: "flames, glowing embers and incandescent heat", environment: "volcanic craters with drifting embers" },
  water: { label: "Water", cues: "fins, bubbles and flowing water currents", environment: "turquoise waves and suspended sea spray" },
  electric: { label: "Electric", cues: "sparks, lightning bolts and luminous static", environment: "thunderstorm with forked lightning between clouds" },
  grass: { label: "Grass", cues: "leaves, vines, petals and fresh sprouts", environment: "lush jungle with light filtering through leaves" },
  ice: { label: "Ice", cues: "crystals, frost and translucent ice plates", environment: "blue glacier with floating ice crystals" },
  fighting: { label: "Fighting", cues: "battle stance, lean muscles and wrapped bandages", environment: "mountain dojo at dawn with dust in the air" },
  poison: { label: "Poison", cues: "bubbling venom, spikes and purple fumes", environment: "violet swamp with toxic vapors and strange flowers" },
  ground: { label: "Ground", cues: "earth plates, sand and weathered rocks", environment: "arid canyon with golden dust" },
  flying: { label: "Flying", cues: "wide wings, feathers and wind currents", environment: "open sky among cotton clouds and wind currents" },
  psychic: { label: "Psychic", cues: "psychic aura, glowing eyes and impossible geometry", environment: "dreamlike dimension with floating shapes and geometric stars" },
  bug: { label: "Bug", cues: "elytra, antennae and articulated legs", environment: "humid forest with fireflies and giant leaves" },
  rock: { label: "Rock", cues: "stone plates, moss and embedded crystals", environment: "ancient cliff with stone dust and dry moss" },
  ghost: { label: "Ghost", cues: "spectral shapes, tattered wisps and glowing eyes", environment: "foggy manor under a full moon with flickering lanterns" },
  dragon: { label: "Dragon", cues: "scales, horns, majestic wings and a powerful tail", environment: "celestial summit among clouds charged with energy" },
  dark: { label: "Dark", cues: "dark fur, deep shadows and a sharp gaze", environment: "nocturnal alley with fog and distant neon lights" },
  steel: { label: "Steel", cues: "metallic armor, rivets and polished shine", environment: "industrial lighthouse with metallic reflections" },
  fairy: { label: "Fairy", cues: "sparkles, ribbons, translucent wings and glitter", environment: "dreamy garden with sparkles, giant flowers and floating glitter" },
};

/**
 * Convierte una descripción libre del usuario en un prompt visual coherente
 * de criatura original estilo carta TCG. Función pura: se testea y se audita.
 */
export interface PromptOptions {
  /** true cuando el usuario adjunta una foto de referencia. */
  hasReference?: boolean;
  /** Paleta dominante extraída de la foto (hex). */
  palette?: string[];
}

export function buildCreaturePrompt(input: CreaturePromptInput, options: PromptOptions = {}): string {
  const theme = TYPE_THEMES[input.type];
  const typeEn = PROMPT_TYPE_EN[input.type];
  const style = STYLE_META[input.style];
  const frame = FRAME_META[input.frame];
  const safeName = stripTrademarkTerms(input.name).slice(0, 32) || "unknown creature";
  const concept = stripTrademarkTerms(input.description).slice(0, 360);
  const paletteHint = (options.palette ?? [])
    .filter((color) => /^#[0-9a-fA-F]{6}$/.test(color))
    .slice(0, 5);
  const referenceClause = options.hasReference
    ? `Reference photo guidance: use the attached image only as a loose reference for colour palette, lighting and mood; do not reproduce its subject, identity, pose or composition — design an original fantasy creature.${paletteHint.length ? ` Palette hint: ${paletteHint.join(", ")}.` : ""}`
    : "";

  const clauses = [
    `Single original ${typeEn.label}-type fantasy creature illustration for a modern collectible trading card.`,
    `Creature name: ${safeName}.`,
    `Concept: ${concept}.`,
    `Visual identity: ${typeEn.cues}; expressive face, readable silhouette, full body, centered three-quarter view, lively pose.`,
    `Art direction: ${style.prompt}. ${frame.prompt}.`,
    `Lighting and color: dramatic volumetric lighting, rich saturated palette anchored in ${theme.gradient[0]} and ${theme.gradient[1]}, atmospheric ${typeEn.environment}.`,
    "No text, no letters, no numbers, no card frame, no borders, no logos, no watermarks, no humans. Wholesome family-friendly fantasy creature, original character design unrelated to any existing franchise.",
  ];
  if (referenceClause) clauses.splice(clauses.length - 1, 0, referenceClause);
  return clauses.join(" ");
}

/** Semilla estable (FNV-1a de 32 bits) a partir de los datos de la creación. */
export function stableSeed(...parts: string[]): number {
  let hash = 2166136261;
  const text = parts.join("|");
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}
