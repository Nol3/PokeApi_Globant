import { randomUUID } from "node:crypto";
import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import type {
  CreationCore,
  CreationMeta,
  CreationStore,
  ListOptions,
  NewCreationInput,
  UpdateCreationPatch,
} from "./types";

interface LikeRow {
  userId: string;
  creationId: string;
  createdAt: string;
}

interface DbShape {
  creations: CreationCore[];
  likes: LikeRow[];
}

const EMPTY_DB: DbShape = { creations: [], likes: [] };

function resolveDataDir(): string {
  if (process.env.POKEFORGE_DATA_DIR) return process.env.POKEFORGE_DATA_DIR;
  if (process.env.VERCEL) return path.join(os.tmpdir(), "pokeforge-data");
  return path.join(process.cwd(), ".data");
}

function clampLimit(limit: number | undefined): number {
  if (!limit || Number.isNaN(limit)) return 12;
  return Math.min(48, Math.max(1, Math.floor(limit)));
}

/**
 * Almacén para desarrollo local / modo sin base de datos: un JSON con
 * metadatos + un fichero binario por ilustración. En Vercel el directorio
 * cae en /tmp (efímero), por lo que en producción se recomienda DATABASE_URL.
 */
export class FileCreationStore implements CreationStore {
  readonly kind = "file" as const;
  readonly durable = false;
  private readonly dir: string;
  private readonly imagesDir: string;
  private readonly dbPath: string;
  private ready: Promise<void> | null = null;
  private queue: Promise<unknown> = Promise.resolve();

  constructor(dir = resolveDataDir()) {
    this.dir = dir;
    this.imagesDir = path.join(dir, "images");
    this.dbPath = path.join(dir, "db.json");
  }

  async init(): Promise<void> {
    if (!this.ready) {
      this.ready = (async () => {
        await fs.mkdir(this.imagesDir, { recursive: true });
        try {
          await fs.access(this.dbPath);
        } catch {
          await this.writeDb(EMPTY_DB);
        }
      })().catch((error) => {
        this.ready = null;
        throw error;
      });
    }
    await this.ready;
  }

  private serialize<T>(task: () => Promise<T>): Promise<T> {
    const run = this.queue.then(task, task);
    this.queue = run.catch(() => undefined);
    return run;
  }

  private async readDb(): Promise<DbShape> {
    await this.init();
    try {
      const raw = await fs.readFile(this.dbPath, "utf8");
      const parsed = JSON.parse(raw) as Partial<DbShape>;
      return {
        creations: Array.isArray(parsed.creations) ? parsed.creations : [],
        likes: Array.isArray(parsed.likes) ? parsed.likes : [],
      };
    } catch {
      return { creations: [], likes: [] };
    }
  }

  private async writeDb(db: DbShape): Promise<void> {
    const tmp = `${this.dbPath}.${randomUUID()}.tmp`;
    await fs.mkdir(this.dir, { recursive: true });
    await fs.writeFile(tmp, JSON.stringify(db), "utf8");
    await fs.rename(tmp, this.dbPath);
  }

  private annotate(core: CreationCore, db: DbShape, viewerId?: string | null): CreationMeta {
    const creationLikes = db.likes.filter((row) => row.creationId === core.id);
    return {
      ...core,
      likes: creationLikes.length,
      liked: Boolean(viewerId && creationLikes.some((row) => row.userId === viewerId)),
    };
  }

  async saveCreation(input: NewCreationInput): Promise<CreationMeta> {
    return this.serialize(async () => {
      await this.init();
      const db = await this.readDb();
      const id = input.id ?? randomUUID();
      const core: CreationCore = {
        id,
        createdAt: new Date().toISOString(),
        ownerId: input.ownerId ?? null,
        name: input.name,
        type: input.type,
        style: input.style,
        frame: input.frame,
        description: input.description,
        prompt: input.prompt,
        creature: input.creature,
        provider: input.provider,
        model: input.model,
        latencyMs: input.latencyMs,
        imageMime: input.image.mime,
        reference: input.reference ?? null,
        set: input.set ?? null,
        editTokenHash: input.editTokenHash ?? null,
        variationSalt: input.variationSalt ?? 0,
        source: input.source ?? "studio",
        ownerName: input.ownerName ?? null,
      };
      await fs.writeFile(path.join(this.imagesDir, id), input.image.data);
      db.creations.unshift(core);
      await this.writeDb(db);
      return this.annotate(core, db, input.ownerId ?? null);
    });
  }

  async getCreation(id: string, viewerId?: string | null): Promise<CreationMeta | null> {
    const db = await this.readDb();
    const core = db.creations.find((item) => item.id === id);
    return core ? this.annotate(core, db, viewerId) : null;
  }

  async getImage(id: string): Promise<{ data: Buffer; mime: string } | null> {
    const db = await this.readDb();
    const core = db.creations.find((item) => item.id === id);
    if (!core) return null;
    try {
      const data = await fs.readFile(path.join(this.imagesDir, id));
      return { data, mime: core.imageMime };
    } catch {
      return null;
    }
  }

  private list(
    db: DbShape,
    predicate: (core: CreationCore) => boolean,
    opts: ListOptions | undefined,
  ): CreationMeta[] {
    const limit = clampLimit(opts?.limit);
    return db.creations
      .filter(predicate)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, limit)
      .map((core) => this.annotate(core, db, opts?.viewerId));
  }

  async listRecent(opts?: ListOptions): Promise<CreationMeta[]> {
    const db = await this.readDb();
    return this.list(db, () => true, opts);
  }

  async listByOwner(ownerId: string, opts?: ListOptions): Promise<CreationMeta[]> {
    const db = await this.readDb();
    return this.list(db, (core) => core.ownerId === ownerId, opts);
  }

  async listLikedByUser(userId: string, opts?: ListOptions): Promise<CreationMeta[]> {
    const db = await this.readDb();
    const likedIds = new Set(
      db.likes.filter((row) => row.userId === userId).map((row) => row.creationId),
    );
    return this.list(db, (core) => likedIds.has(core.id), opts);
  }

  async listBySet(setId: string, opts?: ListOptions): Promise<CreationMeta[]> {
    const db = await this.readDb();
    const limit = clampLimit(opts?.limit ?? 12);
    return db.creations
      .filter((core) => core.set?.id === setId)
      .sort((a, b) => (a.set?.index ?? 0) - (b.set?.index ?? 0))
      .slice(0, limit)
      .map((core) => this.annotate(core, db, opts?.viewerId));
  }

  async updateCreation(
    id: string,
    patch: UpdateCreationPatch,
    viewerId?: string | null,
  ): Promise<CreationMeta | null> {
    return this.serialize(async () => {
      const db = await this.readDb();
      const core = db.creations.find((item) => item.id === id);
      if (!core) return null;
      if (patch.name !== undefined) core.name = patch.name;
      if (patch.description !== undefined) core.description = patch.description;
      if (patch.creature !== undefined) core.creature = patch.creature;
      if (patch.prompt !== undefined) core.prompt = patch.prompt;
      if (patch.provider !== undefined) core.provider = patch.provider;
      if (patch.model !== undefined) core.model = patch.model;
      if (patch.latencyMs !== undefined) core.latencyMs = patch.latencyMs;
      if (patch.variationSalt !== undefined) core.variationSalt = patch.variationSalt;
      if (patch.image) {
        await fs.writeFile(path.join(this.imagesDir, id), patch.image.data);
        core.imageMime = patch.image.mime;
      }
      await this.writeDb(db);
      return this.annotate(core, db, viewerId);
    });
  }

  async setLike(
    userId: string,
    creationId: string,
    liked: boolean,
  ): Promise<{ liked: boolean; likes: number } | null> {
    return this.serialize(async () => {
      const db = await this.readDb();
      const exists = db.creations.some((core) => core.id === creationId);
      if (!exists) return null;
      const index = db.likes.findIndex(
        (row) => row.userId === userId && row.creationId === creationId,
      );
      if (liked && index === -1) {
        db.likes.push({ userId, creationId, createdAt: new Date().toISOString() });
      } else if (!liked && index !== -1) {
        db.likes.splice(index, 1);
      }
      await this.writeDb(db);
      return {
        liked,
        likes: db.likes.filter((row) => row.creationId === creationId).length,
      };
    });
  }
}
