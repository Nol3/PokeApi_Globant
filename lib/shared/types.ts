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

/** Vista pública y serializable de una criatura (sin la imagen en bytes). */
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
}

export interface GenerateResponse {
  creation: CreationView;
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
