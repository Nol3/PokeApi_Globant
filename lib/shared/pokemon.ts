/**
 * Dominio compartido de PokéForge: tipos, estilos, acabados de carta y
 * temas visuales. Sin dependencias de React ni de Node para poder usarlo
 * tanto en el cliente como en el servidor (y en tests).
 */

export const POKEMON_TYPES = [
  "normal",
  "fire",
  "water",
  "electric",
  "grass",
  "ice",
  "fighting",
  "poison",
  "ground",
  "flying",
  "psychic",
  "bug",
  "rock",
  "ghost",
  "dragon",
  "dark",
  "steel",
  "fairy",
] as const;

export type PokemonType = (typeof POKEMON_TYPES)[number];

export const CREATURE_STYLES = [
  "cute",
  "fierce",
  "mystical",
  "robotic",
  "elemental",
  "ancient",
] as const;

export type CreatureStyle = (typeof CREATURE_STYLES)[number];

export const CARD_FRAMES = [
  "classic-holo",
  "illustration-rare",
  "special-art",
  "gold-secret",
] as const;

export type CardFrame = (typeof CARD_FRAMES)[number];

export type TypeIconKey =
  | "circle"
  | "flame"
  | "droplets"
  | "zap"
  | "leaf"
  | "snowflake"
  | "swords"
  | "skull"
  | "mountain"
  | "wind"
  | "eye"
  | "bug"
  | "gem"
  | "ghost"
  | "sparkles"
  | "moon"
  | "shield"
  | "heart";

export interface TypeTheme {
  label: string;
  /** Identificador de icono (se mapea a lucide-react en la capa UI). */
  icon: TypeIconKey;
  base: string;
  light: string;
  deep: string;
  gradient: [string, string];
  /** Entorno sugerido para la ilustración. */
  environment: string;
  /** Rasgos visuales del tipo para el prompt. */
  cues: string;
  /** Frase breve ("un rastro de chispas") para el flavor de la carta. */
  flavor: string;
  /** Frase breve para descripciones de ataques. */
  moveCue: string;
  /** Categoría de criatura (como "Pokémon Ratón"). */
  categories: string[];
  /** Nombres de ataques propios del tipo. */
  moves: string[];
  /** Nombres de habilidades propias del tipo. */
  abilities: string[];
}

export const TYPE_THEMES: Record<PokemonType, TypeTheme> = {
  normal: {
    label: "Normal",
    icon: "circle",
    base: "#B9B7A2",
    light: "#ECE9D6",
    deep: "#3F3D30",
    gradient: ["#E2DFC8", "#8C8970"],
    environment: "pradera serena al atardecer con hierba alta",
    cues: "pelaje suave, formas equilibradas y expresión honesta",
    flavor: "hojas al viento",
    moveCue: "un golpe de aire limpio",
    categories: ["Criatura Serena", "Compañero del Valle", "Guardián del Sendero", "Vagabundo Dócil"],
    moves: [
      "Embate Franco",
      "Placaje Leal",
      "Zarpazo Cordial",
      "Golpe Certero",
      "Carrera Ladera",
      "Empujón Amistoso",
      "Mordisco Firme",
      "Derribo Sencillo",
    ],
    abilities: ["Instinto Sereno", "Corazón Valiente", "Paso Firme", "Vínculo Leal"],
  },
  fire: {
    label: "Fuego",
    icon: "flame",
    base: "#FF7A2F",
    light: "#FFC48A",
    deep: "#4E1207",
    gradient: ["#FF9E3D", "#E2341D"],
    environment: "cráteres volcánicos con ascuas flotando en el aire",
    cues: "llamas, brasas y calor incandescente",
    flavor: "un rastro de chispas",
    moveCue: "una llamarada incandescente",
    categories: ["Zorro de Brasas", "Gatito Volcánico", "Espíritu de la Pira", "Cría de Magma"],
    moves: [
      "Colmillo Ígneo",
      "Erupción Solar",
      "Danza de Brasas",
      "Garra Incandescente",
      "Aliento de Fuego",
      "Meteoro Ardiente",
      "Espiral de Ceniza",
      "Rugido Volcánico",
      "Impacto Piro",
      "Corona de Llamas",
    ],
    abilities: ["Brasa Viva", "Fuego Interior", "Manto de Ceniza", "Corazón de Ascua"],
  },
  water: {
    label: "Agua",
    icon: "droplets",
    base: "#4C9AFF",
    light: "#A9D4FF",
    deep: "#0B2A5B",
    gradient: ["#5BC8FF", "#2457E6"],
    environment: "olas turquesa y lluvia suspendida sobre el mar",
    cues: "aletas, burbujas y corrientes fluidas",
    flavor: "una estela de burbujas",
    moveCue: "una ola a presión",
    categories: ["Nutria Marea", "Foca de Escarcha", "Sirena del Arrecife", "Guardián de la Marea"],
    moves: [
      "Torrente Azul",
      "Burbuja Fugaz",
      "Coletazo de Marea",
      "Pistola Marina",
      "Cascada Errante",
      "Remolino Dulce",
      "Colmillo de Hielo",
      "Danza del Delfín",
      "Marea Creciente",
      "Rugido del Abismo",
    ],
    abilities: ["Compás de Marea", "Burbuja Protectora", "Nado Veloz", "Corriente Vital"],
  },
  electric: {
    label: "Eléctrico",
    icon: "zap",
    base: "#FFD43B",
    light: "#FFF2A8",
    deep: "#4A3400",
    gradient: ["#FFE45C", "#F5A300"],
    environment: "tormenta eléctrica con rayos bifurcados entre nubes",
    cues: "chispas, rayos y estática luminosa",
    flavor: "arcos de estática",
    moveCue: "una descarga chispeante",
    categories: ["Ratón Chispa", "Lince de Relámpago", "Batería Viva", "Cometa Voltio"],
    moves: [
      "Chispazo Veloz",
      "Relámpago Danzante",
      "Impacto Trueno",
      "Carga Bobina",
      "Garra Voltio",
      "Torbellino Estático",
      "Descarga Zigzag",
      "Chispa Traicionera",
      "Tormenta Fulgurante",
      "Placaje Eléctrico",
    ],
    abilities: ["Chispa Rebote", "Batería Interior", "Pararrayos", "Pulso Estático"],
  },
  grass: {
    label: "Planta",
    icon: "leaf",
    base: "#63C74D",
    light: "#BDF2A1",
    deep: "#0E3A12",
    gradient: ["#87E26A", "#1E9E52"],
    environment: "jungla exuberante con luz filtrada por las hojas",
    cues: "hojas, zarcillos, pétalos y brotes tiernos",
    flavor: "pétalos flotando",
    moveCue: "un látigo de enredaderas",
    categories: ["Bulbo del Roble", "Cervatillo Hoja", "Criatura del Invernadero", "Guardián del Claro"],
    moves: [
      "Látigo de Enredadera",
      "Hoja Afilada",
      "Danza de Pétalos",
      "Absorbe Vida",
      "Brote Súbito",
      "Semilla Fugaz",
      "Espina Certera",
      "Rayo Solar",
      "Abrazo de Musgo",
      "Ciclo de Flores",
    ],
    abilities: ["Brotes Vitales", "Fotosíntesis", "Corteza Firme", "Polen Curativo"],
  },
  ice: {
    label: "Hielo",
    icon: "snowflake",
    base: "#7FD9E8",
    light: "#D9F7FF",
    deep: "#0D3A4A",
    gradient: ["#AEEBFF", "#3E9BD1"],
    environment: "glaciar azul con cristales de hielo suspendidos",
    cues: "cristales, escarcha y placas translúcidas",
    flavor: "cristales de escarcha",
    moveCue: "un soplo glacial",
    categories: ["Zorro de Escarcha", "Pingüino del Témpano", "Espíritu Glacial", "Cría de Ventisca"],
    moves: [
      "Ventisca Suave",
      "Aliento Glacial",
      "Cristal Cortante",
      "Colmillo Helado",
      "Danza del Témpano",
      "Granizo Fugaz",
      "Espejo de Hielo",
      "Tormenta Nívea",
      "Pisotón Escarcha",
      "Prisión Gélida",
    ],
    abilities: ["Manto de Escarcha", "Cristal Reflejo", "Frío Sereno", "Ventisca Interior"],
  },
  fighting: {
    label: "Lucha",
    icon: "swords",
    base: "#E2563E",
    light: "#FFB3A3",
    deep: "#4F0F09",
    gradient: ["#FF7A5C", "#B21E2D"],
    environment: "dojo de montaña al amanecer con polvo suspendido",
    cues: "postura de combate, músculos y vendas",
    flavor: "una estela de polvo",
    moveCue: "una patada demoledora",
    categories: ["Discípulo del Dojo", "Tigre de Vendas", "Luchador Errante", "Puño de Montaña"],
    moves: [
      "Puño Directo",
      "Patada Demoledora",
      "Llave Firme",
      "Golpe Marcial",
      "Corriente Demolino",
      "Codazo Veloz",
      "Agarre Leal",
      "Danza del Guerrero",
      "Patada Voladora",
      "Impacto Sísmico",
    ],
    abilities: ["Espíritu de Lucha", "Puño Firme", "Guardia Alta", "Segundo Aliento"],
  },
  poison: {
    label: "Veneno",
    icon: "skull",
    base: "#B45CE0",
    light: "#EBC2FF",
    deep: "#35104A",
    gradient: ["#D77CFF", "#7A1FA8"],
    environment: "pantano violeta con vapores tóxicos y flores extrañas",
    cues: "veneno burbujeante, púas y humo púrpura",
    flavor: "burbujas violetas",
    moveCue: "una nube tóxica",
    categories: ["Serpiente del Pantano", "Gota Viviente", "Espíritu Corrosivo", "Cría de Veneno"],
    moves: [
      "Colmillo Tóxico",
      "Burbuja Ácida",
      "Nube Púrpura",
      "Aguijón Venenoso",
      "Lengua Corrosiva",
      "Lluvia Ácida",
      "Trampa Pegajosa",
      "Danza del Pantano",
      "Explosión Tóxica",
      "Mordisco Inquieto",
    ],
    abilities: ["Piel Corrosiva", "Vapores Dormidos", "Antídoto Natural", "Niebla Tóxica"],
  },
  ground: {
    label: "Tierra",
    icon: "mountain",
    base: "#D9A441",
    light: "#F7DFA6",
    deep: "#4A3010",
    gradient: ["#F0C56B", "#A96B1E"],
    environment: "cañón árido con polvo dorado y rocas estratificadas",
    cues: "placas de tierra, arena y rocas",
    flavor: "polvo dorado",
    moveCue: "un temblor de arena",
    categories: ["Topo del Cañón", "Armadillo Dunas", "Guardián del Desierto", "Cría de Arcilla"],
    moves: [
      "Temblor Súbito",
      "Colmillo de Arena",
      "Fosa Traicionera",
      "Golpe Sísmico",
      "Torrente de Lodo",
      "Danza de Dunas",
      "Roca Rodante",
      "Garra Terrosa",
      "Erupción de Arcilla",
      "Pisotón del Cañón",
    ],
    abilities: ["Piel de Arena", "Temblor Interior", "Madriguera", "Armadura de Arcilla"],
  },
  flying: {
    label: "Volador",
    icon: "wind",
    base: "#9B8CFF",
    light: "#D9D3FF",
    deep: "#261C66",
    gradient: ["#C0B4FF", "#5B7CFA"],
    environment: "cielo abierto entre nubes algodonosas y corrientes de viento",
    cues: "alas amplias, plumas y corrientes de viento",
    flavor: "plumas suspendidas",
    moveCue: "una ráfaga cortante",
    categories: ["Halcón de Nube", "Golondrina del Alba", "Espíritu del Viento", "Cría de Tormenta"],
    moves: [
      "Ráfaga Cortante",
      "Pico Veloz",
      "Danza de Plumas",
      "Vuelo Rasante",
      "Torbellino Amable",
      "Garra del Cielo",
      "Ala Afilada",
      "Ciclón Fugaz",
      "Picado Estelar",
      "Vendaval Errante",
    ],
    abilities: ["Viento a Favor", "Plumas Ligeras", "Ojo de Halcón", "Corriente Cálida"],
  },
  psychic: {
    label: "Psíquico",
    icon: "eye",
    base: "#FF5F9E",
    light: "#FFC2DA",
    deep: "#550E33",
    gradient: ["#FF8FC2", "#B9197B"],
    environment: "dimensión onírica con formas flotantes y estrellas geométricas",
    cues: "aura psíquica, ojos luminosos y geometría imposible",
    flavor: "destellos rosados",
    moveCue: "una onda mental",
    categories: ["Oráculo del Sueño", "Gato de Cristal", "Espíritu Telepático", "Cría de Aurora"],
    moves: [
      "Onda Mental",
      "Mente Veloz",
      "Espejismo Rosa",
      "Hipnosis Suave",
      "Garra Astral",
      "Portal Onírico",
      "Pulso Psíquico",
      "Danza de Estrellas",
      "Presión Mental",
      "Destello Lunar",
    ],
    abilities: ["Tercer Ojo", "Sueño Lúcido", "Aura Intuitiva", "Mente Clara"],
  },
  bug: {
    label: "Bicho",
    icon: "bug",
    base: "#9DBA2E",
    light: "#DCEB8F",
    deep: "#2A3606",
    gradient: ["#C4DE4A", "#5F8A12"],
    environment: "bosque húmedo con luciérnagas y hojas gigantes",
    cues: "élitros, antenas y patas articuladas",
    flavor: "luciérnagas diminutas",
    moveCue: "un aguijón sigiloso",
    categories: ["Escarabajo del Roble", "Polilla de Farol", "Hormiga Hojalata", "Grillo Melódico"],
    moves: [
      "Aguijón Sigiloso",
      "Pinza Veloz",
      "Danza de Antenas",
      "Sedal Pegajoso",
      "Mordisco Mandíbula",
      "Zumbido Molesto",
      "Élitro Cortante",
      "Telaraña Dulce",
      "Embestida Colmena",
      "Enjambre Fugaz",
    ],
    abilities: ["Caparazón Firme", "Antenas Alertas", "Melodía de Grillo", "Instinto de Colmena"],
  },
  rock: {
    label: "Roca",
    icon: "gem",
    base: "#C4A65A",
    light: "#EFE0B4",
    deep: "#3E300F",
    gradient: ["#E3C987", "#7E652E"],
    environment: "acantilado antiguo con polvo de piedra y musgo seco",
    cues: "placas pétreas, musgo y cristales incrustados",
    flavor: "fragmentos de piedra",
    moveCue: "un alud de rocas",
    categories: ["Tortuga del Acantilado", "Gólem Piedra", "Cría de Cuarzo", "Guardián de la Cueva"],
    moves: [
      "Lanzarrocas",
      "Alud Súbito",
      "Golpe Pedernal",
      "Afilar Cristal",
      "Pisotón Granito",
      "Muro de Piedra",
      "Colmillo Cuarzo",
      "Danza del Alud",
      "Avalancha Amable",
      "Garra Sedimentaria",
    ],
    abilities: ["Piel de Piedra", "Coraza Mineral", "Brillo de Cuarzo", "Raíz Antigua"],
  },
  ghost: {
    label: "Fantasma",
    icon: "ghost",
    base: "#8B6FC8",
    light: "#CDBCF2",
    deep: "#21143F",
    gradient: ["#B59BF2", "#4B2F96"],
    environment: "mansión brumosa bajo luna llena con faroles parpadeantes",
    cues: "formas espectrales, jirones y ojos brillantes",
    flavor: "jirones de niebla",
    moveCue: "un susurro espectral",
    categories: ["Farol Errante", "Gato de Niebla", "Espíritu del Desván", "Sombra Curiosa"],
    moves: [
      "Susurro Espectral",
      "Lengua Sombría",
      "Farol Parpadeante",
      "Abrazo de Niebla",
      "Bola Fantasma",
      "Danza de Sombras",
      "Maldición Suave",
      "Garra Espectral",
      "Eco del Pasado",
      "Susto Travieso",
    ],
    abilities: ["Cuerpo Etéreo", "Farol Guía", "Sombra Curiosa", "Susurro Nocturno"],
  },
  dragon: {
    label: "Dragón",
    icon: "sparkles",
    base: "#7A4DFF",
    light: "#C5B0FF",
    deep: "#1F0B66",
    gradient: ["#9C7BFF", "#3B2AE0"],
    environment: "cumbre celestial entre nubes cargadas de energía",
    cues: "escamas, cuernos, alas majestuosas y cola poderosa",
    flavor: "chispas violetas",
    moveCue: "un aliento de tormenta",
    categories: ["Dragón de Cumbre", "Cría de Cometa", "Wyvern del Alba", "Guardián Escamado"],
    moves: [
      "Aliento de Tormenta",
      "Garra Dracónica",
      "Cola del Alba",
      "Rugido Celestial",
      "Vuelo del Dragón",
      "Llama Violeta",
      "Escama Cortante",
      "Danza del Cometa",
      "Furia Ancestral",
      "Meteoro Dracónico",
    ],
    abilities: ["Escamas Nobles", "Aliento de Tormenta", "Orgullo Dracónico", "Corazón de Cometa"],
  },
  dark: {
    label: "Siniestro",
    icon: "moon",
    base: "#6E5A52",
    light: "#C2B0A6",
    deep: "#1E1411",
    gradient: ["#9A7F73", "#2E1F2B"],
    environment: "callejón nocturno con niebla y letreros de neón lejanos",
    cues: "pelaje oscuro, sombras y mirada afilada",
    flavor: "sombras danzantes",
    moveCue: "un zarpazo de sombra",
    categories: ["Gato Callejero", "Zorro Nocturno", "Cuervo de Neón", "Sombra Astuta"],
    moves: [
      "Zarpazo de Sombra",
      "Mordisco Nocturno",
      "Garra Traicionera",
      "Danza del Callejón",
      "Ojo de Neón",
      "Manto de Penumbra",
      "Colmillo Astuto",
      "Robo Fugaz",
      "Aullido Lunar",
      "Emboscada Siniestra",
    ],
    abilities: ["Piel de Penumbra", "Instinto Nocturno", "Mirada Furtiva", "Paso Silencioso"],
  },
  steel: {
    label: "Acero",
    icon: "shield",
    base: "#9AA6C4",
    light: "#E1E7F5",
    deep: "#1F2638",
    gradient: ["#C9D3E8", "#5D6C8E"],
    environment: "faro industrial con reflejos metálicos y chispas de soldadura",
    cues: "armadura metálica, remaches y brillo pulido",
    flavor: "destellos metálicos",
    moveCue: "un impacto de acero",
    categories: ["Autómata del Faro", "Erizo de Engranaje", "Guardián de Latón", "Cría de Titanio"],
    moves: [
      "Impacto de Acero",
      "Garra de Titanio",
      "Escudo Pulido",
      "Tornado de Engranajes",
      "Colmillo Metálico",
      "Placaje Magnético",
      "Danza de Remaches",
      "Punta de Brújula",
      "Presa de Latón",
      "Contraataque Cromado",
    ],
    abilities: ["Armadura Pulida", "Imán Interior", "Reflejo de Faro", "Núcleo de Titanio"],
  },
  fairy: {
    label: "Hada",
    icon: "heart",
    base: "#FF8FC7",
    light: "#FFD3EA",
    deep: "#5E1742",
    gradient: ["#FFB3DD", "#D64AA5"],
    environment: "jardín de ensueño con destellos, flores gigantes y purpurina en el aire",
    cues: "destellos, lazos, alas translúcidas y purpurina",
    flavor: "purpurina flotante",
    moveCue: "un destello encantado",
    categories: ["Hada del Jardín", "Conejo de Algodón", "Estrella Traviesa", "Guardiana del Rocío"],
    moves: [
      "Destello Encantado",
      "Beso de Hada",
      "Viento de Purpurina",
      "Danza de Pétalos",
      "Lazo Brillante",
      "Hechizo Dulce",
      "Estrella Fugaz",
      "Canto de Rocío",
      "Golpe de Algodón",
      "Aura de Deseos",
    ],
    abilities: ["Polvo de Hada", "Deseo Cumplido", "Aura Dulce", "Rocío Sanador"],
  },
};

export interface StyleMeta {
  label: string;
  tagline: string;
  /** Dirección artística para el prompt de imagen. */
  prompt: string;
  /** Sufijos de sabor para textos generados. */
  adjectives: string[];
}

export const STYLE_META: Record<CreatureStyle, StyleMeta> = {
  cute: {
    label: "Adorable",
    tagline: "Ojos grandes y proporciones tiernas",
    prompt:
      "endearing chibi proportions, big expressive sparkling eyes, soft rounded shapes, cheerful playful pose, pastel highlights and cozy warmth",
    adjectives: ["Tierno", "Juguetón", "Rebosante de alegría", "Curioso"],
  },
  fierce: {
    label: "Feroz",
    tagline: "Postura de combate y mirada intensa",
    prompt:
      "powerful fierce stance, sharp features, intense determined gaze, dynamic action pose, dramatic low-angle lighting, battle-ready energy",
    adjectives: ["Salvaje", "Imparable", "Feroz", "Implacable"],
  },
  mystical: {
    label: "Místico",
    tagline: "Aura etérea y motivos cósmicos",
    prompt:
      "ethereal mystical aura, floating runes of light, cosmic swirls, dreamlike atmosphere, luminous particles and arcane glow",
    adjectives: ["Arcano", "Etéreo", "Lunar", "Misterioso"],
  },
  robotic: {
    label: "Mecánico",
    tagline: "Piezas metálicas y juntas luminosas",
    prompt:
      "sleek robotic creature, segmented metallic plating, glowing seams, articulated joints, polished chrome details, sci-fi engineered design",
    adjectives: ["Pulido", "Cuántico", "Motorizado", "Sobrexcitado"],
  },
  elemental: {
    label: "Elemental",
    tagline: "Su cuerpo se funde con su elemento",
    prompt:
      "elemental being whose body merges with its natural element, flowing organic energy, swirling matter orbiting around the body, luminous core",
    adjectives: ["Desatado", "Primigenio", "Torrencial", "Volcánico"],
  },
  ancient: {
    label: "Ancestral",
    tagline: "Reliquia mitológica cubierta de musgo",
    prompt:
      "ancient mythological guardian, weathered stone and moss textures, carved totem motifs, primordial presence, timeless museum-lit aura",
    adjectives: ["Inmemorial", "Petrificado", "Del Alba", "Primitivo"],
  },
};

export interface FrameMeta {
  label: string;
  rarityLabel: string;
  stars: number;
  tagline: string;
  layout: "classic" | "illustration" | "fullart" | "gold";
  /** Dirección artística para el prompt de imagen. */
  prompt: string;
  hpRange: [number, number];
}

export const FRAME_META: Record<CardFrame, FrameMeta> = {
  "classic-holo": {
    label: "Holo Clásica",
    rarityLabel: "Rara Holo",
    stars: 1,
    tagline: "Marco clásico con lámina holográfica",
    layout: "classic",
    prompt:
      "collectible trading card illustration with bold cel-shaded outlines, saturated colors, classic 1990s anime monster art energy",
    hpRange: [70, 150],
  },
  "illustration-rare": {
    label: "Ilustración Rara",
    rarityLabel: "Ilustración Rara",
    stars: 2,
    tagline: "Ilustración extensa y marco iridiscente",
    layout: "illustration",
    prompt:
      "modern illustration-rare collectible card artwork, richly detailed gouache painting with atmospheric depth, golden-hour rim light, refined textures",
    hpRange: [90, 190],
  },
  "special-art": {
    label: "Arte Especial",
    rarityLabel: "Arte Especial Rara",
    stars: 3,
    tagline: "Arte a sangre completa con escena cinematográfica",
    layout: "fullart",
    prompt:
      "full-bleed special-art trading card illustration, cinematic wide scene, dramatic perspective, glowing particles, maximalist detail, artwork fills the entire background",
    hpRange: [120, 240],
  },
  "gold-secret": {
    label: "Secreta Dorada",
    rarityLabel: "Secreta Dorada",
    stars: 4,
    tagline: "Marco dorado de coleccionista con filigrana",
    layout: "gold",
    prompt:
      "opulent gold-accented collectible card illustration, ornate gilded filigree motifs in the background, jewel-like highlights, luxurious dark backdrop",
    hpRange: [150, 280],
  },
};

export const TYPE_LABEL: Record<PokemonType, string> = Object.fromEntries(
  POKEMON_TYPES.map((type) => [type, TYPE_THEMES[type].label]),
) as Record<PokemonType, string>;

/** Tipo atacante al que este tipo es débil (tabla clásica simplificada). */
export const WEAKNESS_MAP: Record<PokemonType, PokemonType> = {
  normal: "fighting",
  fire: "water",
  water: "electric",
  electric: "ground",
  grass: "fire",
  ice: "fire",
  fighting: "psychic",
  poison: "psychic",
  ground: "water",
  flying: "electric",
  psychic: "bug",
  bug: "fire",
  rock: "water",
  ghost: "dark",
  dragon: "ice",
  dark: "fairy",
  steel: "fire",
  fairy: "steel",
};
