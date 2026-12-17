import { randomUUID } from "node:crypto";
import { Pool, type QueryResultRow } from "pg";
import type { CardFrame, CreatureStyle, PokemonType } from "../../shared/pokemon";
import type { Creature } from "../../shared/types";
import type { ReferenceMeta, SetMeta } from "../../shared/types";
import type {
  CreationCore,
  CreationMeta,
  CreationStore,
  ListOptions,
  NewCreationInput,
  UpdateCreationPatch,
} from "./types";

const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS pf_creations (
  id text PRIMARY KEY,
  created_at timestamptz NOT NULL DEFAULT now(),
  owner_id text,
  name text NOT NULL,
  type text NOT NULL,
  style text NOT NULL,
  frame text NOT NULL,
  description text NOT NULL,
  prompt text NOT NULL,
  creature jsonb NOT NULL,
  provider text NOT NULL,
  model text NOT NULL,
  latency_ms integer NOT NULL DEFAULT 0,
  image_mime text NOT NULL,
  image_data text NOT NULL,
  reference jsonb,
  set_meta jsonb,
  edit_token_hash text,
  variation_salt integer NOT NULL DEFAULT 0,
  source text NOT NULL DEFAULT 'studio',
  owner_name text
);
ALTER TABLE pf_creations ADD COLUMN IF NOT EXISTS reference jsonb;
ALTER TABLE pf_creations ADD COLUMN IF NOT EXISTS set_meta jsonb;
ALTER TABLE pf_creations ADD COLUMN IF NOT EXISTS edit_token_hash text;
ALTER TABLE pf_creations ADD COLUMN IF NOT EXISTS variation_salt integer NOT NULL DEFAULT 0;
ALTER TABLE pf_creations ADD COLUMN IF NOT EXISTS source text NOT NULL DEFAULT 'studio';
ALTER TABLE pf_creations ADD COLUMN IF NOT EXISTS owner_name text;
CREATE INDEX IF NOT EXISTS pf_creations_created_at_idx ON pf_creations (created_at DESC);
CREATE INDEX IF NOT EXISTS pf_creations_owner_idx ON pf_creations (owner_id);
CREATE TABLE IF NOT EXISTS pf_likes (
  user_id text NOT NULL,
  creation_id text NOT NULL REFERENCES pf_creations(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, creation_id)
);
CREATE INDEX IF NOT EXISTS pf_likes_user_idx ON pf_likes (user_id);
CREATE INDEX IF NOT EXISTS pf_creations_set_idx ON pf_creations ((set_meta->>'id'));
`;

const META_COLUMNS = `
  c.id, c.created_at, c.owner_id, c.name, c.type, c.style, c.frame,
  c.description, c.prompt, c.creature, c.provider, c.model, c.latency_ms,
  c.image_mime, c.reference, c.set_meta, c.edit_token_hash, c.variation_salt, c.source, c.owner_name,
  (SELECT COUNT(*)::int FROM pf_likes l WHERE l.creation_id = c.id) AS likes,
  EXISTS(
    SELECT 1 FROM pf_likes l WHERE l.creation_id = c.id AND l.user_id = $1
  ) AS liked
`;

interface MetaRow extends QueryResultRow {
  id: string;
  created_at: string | Date;
  owner_id: string | null;
  name: string;
  type: string;
  style: string;
  frame: string;
  description: string;
  prompt: string;
  creature: Creature;
  provider: string;
  model: string;
  latency_ms: number;
  image_mime: string;
  reference: ReferenceMeta | null;
  set_meta: SetMeta | null;
  edit_token_hash: string | null;
  variation_salt: number;
  source: string;
  owner_name: string | null;
  likes: number | string;
  liked: boolean;
}

function rowToMeta(row: MetaRow): CreationMeta {
  return {
    id: row.id,
    createdAt: new Date(row.created_at).toISOString(),
    ownerId: row.owner_id,
    name: row.name,
    type: row.type as PokemonType,
    style: row.style as CreatureStyle,
    frame: row.frame as CardFrame,
    description: row.description,
    prompt: row.prompt,
    creature: row.creature,
    provider: row.provider,
    model: row.model,
    latencyMs: Number(row.latency_ms),
    imageMime: row.image_mime,
    reference: row.reference ?? null,
    set: row.set_meta ?? null,
    editTokenHash: row.edit_token_hash ?? null,
    variationSalt: Number(row.variation_salt ?? 0),
    source: (row.source as CreationCore["source"]) ?? "studio",
    ownerName: row.owner_name ?? null,
    likes: Number(row.likes),
    liked: Boolean(row.liked),
  };
}

function clampLimit(limit: number | undefined): number {
  if (!limit || Number.isNaN(limit)) return 12;
  return Math.min(48, Math.max(1, Math.floor(limit)));
}

/**
 * Persistencia PostgreSQL (Neon, Supabase, Vercel Postgres, Railway…).
 * Crea el esquema de forma perezosa e idempotente la primera vez que se usa.
 * Las ilustraciones se guardan en base64 en la propia fila para no depender
 * de otro servicio de almacenamiento.
 */
export class PostgresCreationStore implements CreationStore {
  readonly kind = "postgres" as const;
  readonly durable = true;
  private readonly pool: Pool;
  private schemaReady: Promise<void> | null = null;

  constructor(connectionString: string) {
    const isLocal = /localhost|127\.0\.0\.1/.test(connectionString);
    this.pool = new Pool({
      connectionString,
      ssl: isLocal ? undefined : { rejectUnauthorized: false },
      max: 2,
      idleTimeoutMillis: 10_000,
      connectionTimeoutMillis: 8_000,
      allowExitOnIdle: true,
    });
  }

  async init(): Promise<void> {
    if (!this.schemaReady) {
      this.schemaReady = this.pool.query(SCHEMA_SQL).then(
        () => undefined,
        (error) => {
          this.schemaReady = null;
          throw error;
        },
      );
    }
    await this.schemaReady;
  }

  async saveCreation(input: NewCreationInput): Promise<CreationMeta> {
    await this.init();
    const id = input.id ?? randomUUID();
    const imageBase64 = input.image.data.toString("base64");
    const createdAt = new Date();
    await this.pool.query(
      `INSERT INTO pf_creations
        (id, created_at, owner_id, name, type, style, frame, description, prompt,
         creature, provider, model, latency_ms, image_mime, image_data,
         reference, set_meta, edit_token_hash, variation_salt, source, owner_name)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21)`,
      [
        id,
        createdAt.toISOString(),
        input.ownerId ?? null,
        input.name,
        input.type,
        input.style,
        input.frame,
        input.description,
        input.prompt,
        JSON.stringify(input.creature),
        input.provider,
        input.model,
        input.latencyMs,
        input.image.mime,
        imageBase64,
        input.reference ? JSON.stringify(input.reference) : null,
        input.set ? JSON.stringify(input.set) : null,
        input.editTokenHash ?? null,
        input.variationSalt ?? 0,
        input.source ?? "studio",
        input.ownerName ?? null,
      ],
    );
    return {
      id,
      createdAt: createdAt.toISOString(),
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
      likes: 0,
      liked: false,
    };
  }

  async getCreation(id: string, viewerId?: string | null): Promise<CreationMeta | null> {
    await this.init();
    const result = await this.pool.query<MetaRow>(
      `SELECT ${META_COLUMNS} FROM pf_creations c WHERE c.id = $2 LIMIT 1`,
      [viewerId ?? null, id],
    );
    return result.rows[0] ? rowToMeta(result.rows[0]) : null;
  }

  async getImage(id: string): Promise<{ data: Buffer; mime: string } | null> {
    await this.init();
    const result = await this.pool.query<{ image_mime: string; image_data: string }>(
      "SELECT image_mime, image_data FROM pf_creations WHERE id = $1 LIMIT 1",
      [id],
    );
    const row = result.rows[0];
    if (!row) return null;
    return { data: Buffer.from(row.image_data, "base64"), mime: row.image_mime };
  }

  async listRecent(opts?: ListOptions): Promise<CreationMeta[]> {
    await this.init();
    const result = await this.pool.query<MetaRow>(
      `SELECT ${META_COLUMNS} FROM pf_creations c
       ORDER BY c.created_at DESC LIMIT $2`,
      [opts?.viewerId ?? null, clampLimit(opts?.limit)],
    );
    return result.rows.map(rowToMeta);
  }

  async listByOwner(ownerId: string, opts?: ListOptions): Promise<CreationMeta[]> {
    await this.init();
    const result = await this.pool.query<MetaRow>(
      `SELECT ${META_COLUMNS} FROM pf_creations c
       WHERE c.owner_id = $3
       ORDER BY c.created_at DESC LIMIT $2`,
      [opts?.viewerId ?? null, clampLimit(opts?.limit), ownerId],
    );
    return result.rows.map(rowToMeta);
  }

  async listLikedByUser(userId: string, opts?: ListOptions): Promise<CreationMeta[]> {
    await this.init();
    const result = await this.pool.query<MetaRow>(
      `SELECT ${META_COLUMNS} FROM pf_creations c
       JOIN pf_likes mine ON mine.creation_id = c.id AND mine.user_id = $3
       ORDER BY mine.created_at DESC LIMIT $2`,
      [opts?.viewerId ?? userId, clampLimit(opts?.limit), userId],
    );
    return result.rows.map(rowToMeta);
  }

  async listBySet(setId: string, opts?: ListOptions): Promise<CreationMeta[]> {
    await this.init();
    const result = await this.pool.query<MetaRow>(
      `SELECT ${META_COLUMNS} FROM pf_creations c
       WHERE c.set_meta->>'id' = $3
       ORDER BY (c.set_meta->>'index')::int ASC LIMIT $2`,
      [opts?.viewerId ?? null, clampLimit(opts?.limit ?? 12), setId],
    );
    return result.rows.map(rowToMeta);
  }

  async updateCreation(
    id: string,
    patch: UpdateCreationPatch,
    viewerId?: string | null,
  ): Promise<CreationMeta | null> {
    await this.init();
    const sets: string[] = [];
    const values: unknown[] = [];
    const push = (column: string, value: unknown, cast = "") => {
      values.push(value);
      sets.push(`${column} = $${values.length}${cast}`);
    };
    if (patch.name !== undefined) push("name", patch.name);
    if (patch.description !== undefined) push("description", patch.description);
    if (patch.creature !== undefined) push("creature", JSON.stringify(patch.creature), "::jsonb");
    if (patch.prompt !== undefined) push("prompt", patch.prompt);
    if (patch.provider !== undefined) push("provider", patch.provider);
    if (patch.model !== undefined) push("model", patch.model);
    if (patch.latencyMs !== undefined) push("latency_ms", patch.latencyMs);
    if (patch.variationSalt !== undefined) push("variation_salt", patch.variationSalt);
    if (patch.image) {
      push("image_mime", patch.image.mime);
      push("image_data", patch.image.data.toString("base64"));
    }
    if (sets.length === 0) return this.getCreation(id, viewerId);
    values.push(id);
    const result = await this.pool.query(
      `UPDATE pf_creations SET ${sets.join(", ")} WHERE id = $${values.length} RETURNING id`,
      values,
    );
    if (result.rowCount === 0) return null;
    return this.getCreation(id, viewerId);
  }

  async setLike(
    userId: string,
    creationId: string,
    liked: boolean,
  ): Promise<{ liked: boolean; likes: number } | null> {
    await this.init();
    const exists = await this.pool.query("SELECT 1 FROM pf_creations WHERE id = $1 LIMIT 1", [
      creationId,
    ]);
    if (exists.rowCount === 0) return null;
    if (liked) {
      await this.pool.query(
        `INSERT INTO pf_likes (user_id, creation_id) VALUES ($1, $2)
         ON CONFLICT (user_id, creation_id) DO NOTHING`,
        [userId, creationId],
      );
    } else {
      await this.pool.query("DELETE FROM pf_likes WHERE user_id = $1 AND creation_id = $2", [
        userId,
        creationId,
      ]);
    }
    const count = await this.pool.query<{ count: string }>(
      "SELECT COUNT(*)::int AS count FROM pf_likes WHERE creation_id = $1",
      [creationId],
    );
    return { liked, likes: Number(count.rows[0]?.count ?? 0) };
  }
}

export type { CreationCore };
