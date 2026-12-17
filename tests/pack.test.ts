import { describe, expect, it } from "vitest";
import {
  PACK_ODDS,
  PACK_TOTAL_WEIGHT,
  packDateKey,
  packOddsTable,
  packResetAt,
  packTierById,
  pickPackTier,
} from "@/lib/pack";

describe("sobre diario: probabilidades públicas", () => {
  it("las rarezas suman 100 y la tabla pública cuadra", () => {
    expect(PACK_TOTAL_WEIGHT).toBe(100);
    const table = packOddsTable();
    expect(table.map((row) => row.id)).toEqual(["common", "rare", "epic", "legendary"]);
    expect(table.map((row) => row.percent)).toEqual([55, 25, 15, 5]);
    expect(table.reduce((sum, row) => sum + row.percent, 0)).toBe(100);
    expect(table.map((row) => row.stars)).toEqual([1, 2, 3, 4]);
  });

  it("reparte los 10 000 resultados del dado según los tramos publicados", () => {
    const counts: Record<string, number> = {};
    for (let roll = 0; roll < 10000; roll += 1) {
      const tier = pickPackTier(roll);
      counts[tier] = (counts[tier] ?? 0) + 1;
    }
    expect(counts).toEqual({ common: 5500, rare: 2500, epic: 1500, legendary: 500 });
    expect(pickPackTier(0)).toBe("common");
    expect(pickPackTier(5499)).toBe("common");
    expect(pickPackTier(5500)).toBe("rare");
    expect(pickPackTier(7999)).toBe("rare");
    expect(pickPackTier(8000)).toBe("epic");
    expect(pickPackTier(9499)).toBe("epic");
    expect(pickPackTier(9500)).toBe("legendary");
    expect(pickPackTier(9999)).toBe("legendary");
    expect(pickPackTier(10000)).toBe("common");
  });

  it("resuelve rarezas por id, con caída segura a común", () => {
    expect(packTierById("legendary").frame).toBe("gold-secret");
    expect(packTierById("epic").labelEn).toBe("Epic");
    expect(packTierById("desconocida").id).toBe(PACK_ODDS[0].id);
  });

  it("define la jornada en UTC y su hora de renovación", () => {
    const late = new Date("2026-12-17T23:59:59.000Z");
    expect(packDateKey(late)).toBe("2026-12-17");
    expect(packResetAt(late)).toBe("2026-12-18T00:00:00.000Z");
  });
});
