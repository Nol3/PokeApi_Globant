import { describe, expect, it } from "vitest";
import { computeMissions, MISSION_DEFS } from "@/lib/missions";
import type { CardFrame, PokemonType } from "@/lib/shared/pokemon";
import type { ReferenceMeta } from "@/lib/shared/types";

type Lite = {
  type: PokemonType;
  frame: CardFrame;
  source?: "studio" | "set" | "pack";
  reference?: ReferenceMeta | null;
  set?: { id: string; name: string; index: number; size: number } | null;
};

const base: Lite = { type: "fire", frame: "classic-holo", source: "studio" };

function missionMap(items: Lite[]) {
  return Object.fromEntries(computeMissions(items).map((mission) => [mission.id, mission]));
}

describe("computeMissions", () => {
  it("sin creaciones todas las misiones están a 0 y ninguna completada", () => {
    const result = computeMissions([]);
    expect(result).toHaveLength(MISSION_DEFS.length);
    expect(result.every((mission) => mission.progress === 0 && !mission.done)).toBe(true);
  });

  it("cuenta tipos y acabados distintos y limita el progreso al objetivo", () => {
    const types: PokemonType[] = ["fire", "water", "grass", "electric", "ice", "ghost", "dragon"];
    const frames: CardFrame[] = ["classic-holo", "illustration-rare", "special-art", "gold-secret"];
    const items: Lite[] = types.map((type, index) => ({
      type,
      frame: frames[index % frames.length],
    }));
    const map = missionMap(items);
    expect(map.types).toMatchObject({ progress: 6, goal: 6, done: true });
    expect(map.finishes).toMatchObject({ progress: 4, goal: 4, done: true });
    expect(map.forge).toMatchObject({ progress: 7, goal: 8, done: false });

    const fifteen = Array.from({ length: 15 }, () => base);
    expect(missionMap(fifteen).forge.progress).toBe(8);
  });

  it("detecta sobre diario, foto de referencia y set completo", () => {
    const set = (index: number) => ({ id: "set-1", name: "Roble", index, size: 4 });
    const three: Lite[] = [0, 1, 2].map((index) => ({ ...base, set: set(index) }));
    expect(missionMap(three).set).toMatchObject({ progress: 0, done: false });

    const four: Lite[] = [0, 1, 2, 3].map((index) => ({ ...base, set: set(index) }));
    expect(missionMap(four).set).toMatchObject({ progress: 1, done: true });

    const extras: Lite[] = [
      { ...base, source: "pack", reference: { palette: ["#112233"], typeHint: "fire", usedByProvider: "palette" } },
    ];
    const map = missionMap(extras);
    expect(map.pack).toMatchObject({ progress: 1, done: true });
    expect(map.photo).toMatchObject({ progress: 1, done: true });
  });
});
