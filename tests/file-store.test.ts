import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { generateCreature } from "@/lib/creature";
import { FileCreationStore } from "@/lib/server/store/file-store";
import type { NewCreationInput } from "@/lib/server/store/types";

const creature = generateCreature({
  name: "Pyrofel",
  description: "Un zorro de ascuas con cola de llama.",
  type: "fire",
  style: "fierce",
  frame: "illustration-rare",
});

function input(overrides: Partial<NewCreationInput> = {}): NewCreationInput {
  return {
    ownerId: null,
    name: "Pyrofel",
    type: "fire",
    style: "fierce",
    frame: "illustration-rare",
    description: "Un zorro de ascuas con cola de llama.",
    prompt: "prompt de prueba",
    creature,
    provider: "demo",
    model: "procedural-svg",
    latencyMs: 12,
    imageMime: "image/svg+xml",
    image: { data: Buffer.from("<svg>hola</svg>"), mime: "image/svg+xml" },
    ...overrides,
  };
}

describe("FileCreationStore", () => {
  let dir: string;
  let store: FileCreationStore;

  beforeEach(async () => {
    dir = await mkdtemp(path.join(os.tmpdir(), "pokeforge-test-"));
    store = new FileCreationStore(dir);
  });

  afterEach(async () => {
    await rm(dir, { recursive: true, force: true });
  });

  it("guarda, recupera metadatos e imagen", async () => {
    const saved = await store.saveCreation({ ...input(), id: "creacion-uno" });
    expect(saved.id).toBe("creacion-uno");
    expect(saved.likes).toBe(0);
    expect(saved.createdAt).toMatch(/^\d{4}-\d{2}-\d{2}T/);

    const fetched = await store.getCreation("creacion-uno");
    expect(fetched?.name).toBe("Pyrofel");
    expect(fetched?.creature).toEqual(creature);

    const image = await store.getImage("creacion-uno");
    expect(image?.mime).toBe("image/svg+xml");
    expect(image?.data.toString()).toBe("<svg>hola</svg>");
  });

  it("devuelve null para ids inexistentes", async () => {
    expect(await store.getCreation("no-existe")).toBeNull();
    expect(await store.getImage("no-existe")).toBeNull();
    expect(await store.setLike("u1", "no-existe", true)).toBeNull();
  });

  it("lista recientes en orden inverso y filtra por propietario", async () => {
    const first = await store.saveCreation({ ...input({ name: "Primera" }), id: "aaa111" });
    await new Promise((resolve) => setTimeout(resolve, 5));
    const second = await store.saveCreation({
      ...input({ name: "Segunda", ownerId: "user-1" }),
      id: "bbb222",
    });
    const recent = await store.listRecent({ limit: 10 });
    expect(recent.map((item) => item.id)).toEqual([second.id, first.id]);
    expect((await store.listRecent({ limit: 1 })).map((item) => item.id)).toEqual([second.id]);
    expect((await store.listByOwner("user-1")).map((item) => item.id)).toEqual([second.id]);
    expect(await store.listByOwner("otro")).toEqual([]);
  });

  it("gestiona me gusta de forma idempotente y anota liked por visitante", async () => {
    await store.saveCreation({ ...input(), id: "creacion-like" });

    const liked = await store.setLike("user-1", "creacion-like", true);
    expect(liked).toEqual({ liked: true, likes: 1 });
    expect(await store.setLike("user-1", "creacion-like", true)).toEqual({ liked: true, likes: 1 });
    expect(await store.setLike("user-2", "creacion-like", true)).toEqual({ liked: true, likes: 2 });

    const asUser1 = await store.getCreation("creacion-like", "user-1");
    expect(asUser1?.liked).toBe(true);
    expect(asUser1?.likes).toBe(2);
    const asGuest = await store.getCreation("creacion-like", null);
    expect(asGuest?.liked).toBe(false);

    const likedList = await store.listLikedByUser("user-1", { viewerId: "user-1" });
    expect(likedList.map((item) => item.id)).toEqual(["creacion-like"]);
    expect(likedList[0].liked).toBe(true);
    expect(await store.listLikedByUser("user-3")).toEqual([]);

    expect(await store.setLike("user-1", "creacion-like", false)).toEqual({ liked: false, likes: 1 });
    expect(await store.setLike("user-1", "creacion-like", false)).toEqual({ liked: false, likes: 1 });
  });
});
