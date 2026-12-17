import "server-only";
import { FileCreationStore } from "./file-store";
import { PostgresCreationStore } from "./postgres-store";
import type { CreationStore } from "./types";

type StoreGlobal = typeof globalThis & { __pokeforgeStore?: CreationStore };

/**
 * Selecciona el almacén según el entorno:
 * - DATABASE_URL presente → PostgreSQL (persistente y multi-instancia).
 * - Sin DATABASE_URL → ficheros locales (o /tmp en Vercel, efímero).
 */
export function getStore(): CreationStore {
  const globalRef = globalThis as StoreGlobal;
  if (globalRef.__pokeforgeStore) return globalRef.__pokeforgeStore;
  const store: CreationStore = process.env.DATABASE_URL
    ? new PostgresCreationStore(process.env.DATABASE_URL)
    : new FileCreationStore();
  globalRef.__pokeforgeStore = store;
  return store;
}

export type {
  CreationCore,
  CreationMeta,
  CreationStore,
  ListOptions,
  NewCreationInput,
} from "./types";
