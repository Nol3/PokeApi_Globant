import type { CardFrame, CreatureStyle, PokemonType } from "../../shared/pokemon";
import type { Creature } from "../../shared/types";

export interface CreationCore {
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
  imageMime: string;
}

export interface CreationMeta extends CreationCore {
  likes: number;
  liked: boolean;
}

export interface NewCreationInput
  extends Omit<CreationCore, "id" | "createdAt" | "imageMime"> {
  id?: string;
  imageMime?: string;
  image: { data: Buffer; mime: string };
}

export interface ListOptions {
  limit?: number;
  viewerId?: string | null;
}

export interface CreationStore {
  readonly kind: "file" | "postgres";
  /** true si los datos sobreviven a reinicios/redeploys. */
  readonly durable: boolean;
  init(): Promise<void>;
  saveCreation(input: NewCreationInput): Promise<CreationMeta>;
  getCreation(id: string, viewerId?: string | null): Promise<CreationMeta | null>;
  getImage(id: string): Promise<{ data: Buffer; mime: string } | null>;
  listRecent(opts?: ListOptions): Promise<CreationMeta[]>;
  listByOwner(ownerId: string, opts?: ListOptions): Promise<CreationMeta[]>;
  listLikedByUser(userId: string, opts?: ListOptions): Promise<CreationMeta[]>;
  /** Devuelve null si la creación no existe. */
  setLike(
    userId: string,
    creationId: string,
    liked: boolean,
  ): Promise<{ liked: boolean; likes: number } | null>;
}
