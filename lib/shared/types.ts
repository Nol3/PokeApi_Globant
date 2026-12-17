import type { CardFrame, CreatureStyle, PokemonType } from "./pokemon";

export interface CreatureMove {
  name: string;
  /** Coste de energía (orbs). */
  cost: number;
  damage: number;
  description: string;
}

export interface CreatureAbility {
  name: string;
  description: string;
}

export interface Creature {
  dexNumber: number;
  hp: number;
  category: string;
  heightM: number;
  weightKg: number;
  ability: CreatureAbility;
  moves: [CreatureMove, CreatureMove];
  weakness: { type: PokemonType; multiplier: "×2" };
  retreat: number;
  flavor: string;
  rarity: { label: string; stars: number };
  setCode: string;
}

/** Metadatos de una foto de referencia: nunca se guarda la imagen original. */
export interface ReferenceMeta {
  /** Hasta 5 colores dominantes extraídos en el navegador (hex). */
  palette: string[];
  /** Tipo sugerido a partir del tono dominante de la foto. */
  typeHint: PokemonType | null;
  /** Cómo se usó la referencia al ilustrar: imagen enviada al modelo o solo paleta. */
  usedByProvider: "image" | "palette";
}

/** Pertenencia de una carta a un set de 4 criaturas. */
export interface SetMeta {
  id: string;
  name: string;
  index: number;
  size: number;
}

/** Vista pública y serializable de una criatura (sin la imagen en bytes). */
export type CreationSource = "studio" | "set" | "pack";

export interface CreationView {
  id: string;
  createdAt: string;
  ownerId: string | null;
  name: string;
  type: PokemonType;
  style: CreatureStyle;
  frame: CardFrame;
  description: string;
  prompt: string;
  creature: Creature;
  provider: string;
  model: string;
  latencyMs: number;
  likes: number;
  liked: boolean;
  /** URL same-origin de la ilustración: /api/creations/{id}/image (o ruta estática en ejemplos). */
  imageUrl: string;
  /** Solo se incluye en la respuesta de /api/generate: permite pintar la carta al instante. */
  imageDataUrl?: string;
  /** Marca las criaturas de ejemplo que no viven en la base de datos. */
  isExample?: boolean;
  /** Metadatos de la foto de referencia, si la criatura se forjó a partir de una. */
  reference?: ReferenceMeta | null;
  /** Set al que pertenece la carta, si se forjó como parte de un set. */
  set?: SetMeta | null;
  /** Origen de la carta: estudio, set de 4 o sobre diario. */
  source?: CreationSource;
}

export interface GenerateResponse {
  creation: CreationView;
  /** Token de edición para el creador invitado (se muestra una sola vez). */
  editToken?: string;
}

export interface UpdateCreationRequest {
  name: string;
  description: string;
  hp: number;
  category: string;
  abilityName: string;
  abilityDescription: string;
  moves: Array<{ name: string; cost: number; damage: number; description: string }>;
  flavor: string;
}

export interface VariationRequest {
  kind: "art" | "sheet";
}

export interface SetGenerateRequest {
  theme: string;
  setName: string;
  style: CreatureStyle;
  frame: CardFrame;
}

export interface SetGenerateResponse {
  set: { id: string; name: string; size: number };
  creations: CreationView[];
  editTokens: Record<string, string>;
}

export interface LikeResponse {
  liked: boolean;
  likes: number;
}

export interface ApiError {
  error: string;
  code?: string;
}

export interface HealthResponse {
  ok: boolean;
  provider: string;
  model: string;
  providerConfigured: boolean;
  persistence: "postgres" | "file";
  persistenceDurable: boolean;
  demoMode: boolean;
}
