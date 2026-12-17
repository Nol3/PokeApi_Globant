import type { CardFrame, CreatureStyle, PokemonType } from "./shared/pokemon";
import { stableSeed } from "./prompt";

export const SET_SIZE = 4;

export interface SetBrief {
  index: number;
  name: string;
  description: string;
  type: PokemonType;
  style: CreatureStyle;
  frame: CardFrame;
}

export interface SetBriefInput {
  theme: string;
  setName: string;
  style: CreatureStyle;
  frame: CardFrame;
}

/** Grupos de tipos asociados a palabras clave del tema (español e inglés). */
const THEME_TYPE_GROUPS: Array<{ keywords: RegExp; types: PokemonType[] }> = [
  { keywords: /(bosque|forest|selva|jungle|arbol|tree|hoja|leaf|primavera|spring)/i, types: ["grass", "bug", "fairy", "dark"] },
  { keywords: /(volc|volcan|lava|fuego|fire|magma|ceniza|forge|forja)/i, types: ["fire", "rock", "dragon", "steel"] },
  { keywords: /(mar|ocean|oceano|agua|water|ola|wave|r[ií]o|river|lluvia|rain)/i, types: ["water", "ice", "flying", "electric"] },
  { keywords: /(hielo|ice|nieve|snow|invierno|winter|glaciar|glacier|aurora)/i, types: ["ice", "water", "flying", "ghost"] },
  { keywords: /(ciudad|city|cyber|tech|ne[oó]n|futuro|future|robot|metro)/i, types: ["electric", "steel", "psychic", "dark"] },
  { keywords: /(noche|night|sombra|shadow|fantasma|ghost|cementerio|ruin|ruina)/i, types: ["ghost", "dark", "psychic", "poison"] },
  { keywords: /(desierto|desert|arena|sand|monta[nñ]a|mountain|roca|rock|cueva|cave)/i, types: ["ground", "rock", "fighting", "flying"] },
  { keywords: /(jard[ií]n|garden|flor|flower|hada|fairy|sue[nñ]o|dream|magia|magic)/i, types: ["fairy", "grass", "psychic", "water"] },
  { keywords: /(tormenta|storm|trueno|thunder|rayo|lightning|viento|wind|cielo|sky)/i, types: ["electric", "flying", "dragon", "water"] },
  { keywords: /(veneno|poison|pantano|swamp|t[oó]xico|acid|[aá]cido)/i, types: ["poison", "ghost", "bug", "dark"] },
];

const DEFAULT_TYPES: PokemonType[] = ["fire", "water", "grass", "electric"];

/** Prefijos y sufijos por tipo para inventar nombres propios originales. */
const NAME_PARTS: Record<PokemonType, { prefixes: string[]; suffixes: string[] }> = {
  normal: { prefixes: ["Lumo", "Talo", "Brio", "Misu"], suffixes: ["rin", "telo", "milo", "nara"] },
  fire: { prefixes: ["Pyro", "Igna", "Cinda", "Vulka"], suffixes: ["fel", "ron", "mira", "gorn"] },
  water: { prefixes: ["Aqua", "Mari", "Nym", "Brisa"], suffixes: ["fin", "lora", "tide", "mar"] },
  electric: { prefixes: ["Volt", "Zapa", "Chis", "Lum"], suffixes: ["rix", "tuno", "zol", "karo"] },
  grass: { prefixes: ["Verd", "Flo", "Rama", "Mus"], suffixes: ["rak", "lino", "seta", "gorn"] },
  ice: { prefixes: ["Cryo", "Niv", "Frost", "Eula"], suffixes: ["yx", "lina", "mira", "kell"] },
  fighting: { prefixes: ["Braw", "Kura", "Titan", "Lucha"], suffixes: ["gar", "dex", "muro", "khan"] },
  poison: { prefixes: ["Tox", "Ven", "Mias", "Fang"], suffixes: ["ora", "zul", "mira", "nox"] },
  ground: { prefixes: ["Terr", "Dune", "Geo", "Lodo"], suffixes: ["rak", "mud", "zol", "kir"] },
  flying: { prefixes: ["Aero", "Vela", "Pluma", "Zeph"], suffixes: ["yn", "riel", "kora", "miel"] },
  psychic: { prefixes: ["Psi", "Mente", "Astro", "Ony"], suffixes: ["ra", "lith", "mora", "vex"] },
  bug: { prefixes: ["Bicho", "Skar", "Ante", "Miel"], suffixes: ["jo", "lix", "zul", "mora"] },
  rock: { prefixes: ["Petra", "Roc", "Grim", "Basal"], suffixes: ["tus", "muro", "khan", "lith"] },
  ghost: { prefixes: ["Spec", "Umbra", "Wisp", "Nyx"], suffixes: ["ra", "mora", "veil", "lith"] },
  dragon: { prefixes: ["Draco", "Wyrm", "Aero", "Saga"], suffixes: ["nax", "thor", "mira", "gorn"] },
  dark: { prefixes: ["Noct", "Umbra", "Sable", "Kuro"], suffixes: ["nyx", "fang", "mora", "veil"] },
  steel: { prefixes: ["Ferro", "Chrome", "Mag", "Acero"], suffixes: ["nox", "tun", "lith", "dex"] },
  fairy: { prefixes: ["Fae", "Luli", "Aura", "Sylph"], suffixes: ["miel", "ette", "lina", "mora"] },
};

export const TYPE_ARCHETYPES: Record<PokemonType, string> = {
  normal: "un pequeño mamífero de pelaje suave y mirada curiosa",
  fire: "un felino de ascuas que deja estelas de fuego al correr",
  water: "una nutria de corrientes que guarda perlas de marea",
  electric: "un roedor de chispas que se alimenta de tormentas",
  grass: "un cervatillo de hojas y musgo que cuida los brotes",
  ice: "un zorro de escarcha con cristales de hielo en el lomo",
  fighting: "un guerrero compacto de vendas y postura firme",
  poison: "una salamandra de vapores violetas y espinas brillantes",
  ground: "un topo blindado que empuja dunas enteras",
  flying: "un ave planeadora de plumas ligeras y mirada atenta",
  psychic: "un espíritu de luz que lee deseos antes de que se digan",
  bug: "un escarabajo de élitros tornasolados que vive entre flores",
  rock: "un coloso de placas de piedra y musgo antiguo",
  ghost: "un espectro amable que se esconde entre farolas",
  dragon: "un dragón joven de escamas luminosas y alas amplias",
  dark: "un depredador nocturno de pelaje oscuro y mirada afilada",
  steel: "un autómata de acero pulido que protege los engranajes",
  fairy: "un hada de cintas y destellos que endulza los sueños",
};

const STYLE_TAG: Record<CreatureStyle, string> = {
  cute: "de gesto tierno y proporciones redondeadas",
  fierce: "de expresión feroz y actitud decidida",
  mystical: "rodeado de runas flotantes y aura arcana",
  robotic: "con placas y juntas mecánicas muy marcadas",
  elemental: "con su elemento desbordándose alrededor",
  ancient: "con texturas de piedra, musgo y misterio antiguo",
};

/** Devuelve los 4 tipos del set a partir del tema (determinista). */
export function pickSetTypes(theme: string): PokemonType[] {
  const normalized = theme.trim();
  for (const group of THEME_TYPE_GROUPS) {
    if (group.keywords.test(normalized)) return group.types.slice(0, SET_SIZE);
  }
  const rotation = stableSeed(normalized.toLowerCase()) % DEFAULT_TYPES.length;
  return Array.from({ length: SET_SIZE }, (_, i) => DEFAULT_TYPES[(rotation + i) % DEFAULT_TYPES.length]);
}

/** Arquetipo descriptivo (en español) para el tipo dado. */
export function archetypeForType(type: PokemonType): string {
  return TYPE_ARCHETYPES[type];
}

/** Inventa un nombre propio original para un tipo a partir de un número. */
export function inventCreatureName(type: PokemonType, seed: number, offset = 0): string {
  const parts = NAME_PARTS[type];
  const prefix = parts.prefixes[(Math.abs(seed) + offset * 3) % parts.prefixes.length];
  const suffix =
    parts.suffixes[(Math.floor(Math.abs(seed) / 7) + offset) % parts.suffixes.length];
  return `${prefix}${suffix}`;
}

export function setCodePrefix(setName: string): string {
  const letters = setName
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "");
  return (letters.slice(0, 3) || "SET").padEnd(3, "X");
}

/**
 * Construye el plan determinista de un set de 4 criaturas originales: mismos
 * estilo y acabado para todas, tipos distintos según el tema y nombres únicos.
 */
export function buildSetBriefs(input: SetBriefInput): SetBrief[] {
  const theme = input.theme.trim();
  const setName = input.setName.trim();
  const types = pickSetTypes(theme);
  const base = stableSeed(
    theme.toLowerCase(),
    setName.toLowerCase(),
    input.style,
    input.frame,
  );

  return types.map((type, index) => {
    const name = inventCreatureName(type, base, index);
    const description = `${TYPE_ARCHETYPES[type].charAt(0).toUpperCase()}${TYPE_ARCHETYPES[type].slice(1)}; ${STYLE_TAG[input.style]}. Parte del set «${setName}»: ${theme}.`;
    return {
      index,
      name,
      description,
      type,
      style: input.style,
      frame: input.frame,
    };
  });
}
