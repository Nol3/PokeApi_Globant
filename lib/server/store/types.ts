import type { CardFrame, CreatureStyle, PokemonType } from "../../shared/pokemon";
import type { Creature, CreationSource, ReferenceMeta, SetMeta } from "../../shared/types";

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
  /** Metadatos de la foto de referencia (la foto original nunca se persiste). */
  reference: ReferenceMeta | null;
  /** Pertenencia a un set de 4 cartas. */
  set: SetMeta | null;
  /** SHA-256 del token de edición para invitados (nunca se expone en la vista). */
  editTokenHash: string | null;
  /** Contador de variaciones (sirve también para invalidar la caché de la imagen). */
  variationSalt: number;
  /** Origen: estudio, set de 4 o sobre diario. */
  source: CreationSource;
  /** Nombre visible del creador en el momento de guardar (para el perfil público). */
  ownerName: string | null;
}

export interface CreationMeta extends CreationCore {
  likes: number;
  liked: boolean;
}

export interface NewCreationInput
  extends Omit<
    CreationCore,
    | "id"
    | "createdAt"
    | "imageMime"
    | "reference"
    | "set"
    | "editTokenHash"
    | "variationSalt"
    | "source"
    | "ownerName"
  > {
  id?: string;
  imageMime?: string;
  reference?: ReferenceMeta | null;
  set?: SetMeta | null;
  editTokenHash?: string | null;
  variationSalt?: number;
  source?: CreationSource;
  ownerName?: string | null;
  image: { data: Buffer; mime: string };
}

export interface UpdateCreationPatch {
  name?: string;
  description?: string;
  creature?: Creature;
  prompt?: string;
  provider?: string;
  model?: string;
  latencyMs?: number;
  variationSalt?: number;
  image?: { data: Buffer; mime: string };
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
  listBySet(setId: string, opts?: ListOptions): Promise<CreationMeta[]>;
  updateCreation(
    id: string,
    patch: UpdateCreationPatch,
    viewerId?: string | null,
  ): Promise<CreationMeta | null>;
  /** Devuelve null si la creación no existe. */
  setLike(
    userId: string,
    creationId: string,
    liked: boolean,
  ): Promise<{ liked: boolean; likes: number } | null>;
}
