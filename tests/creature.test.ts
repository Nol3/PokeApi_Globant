import { describe, expect, it } from "vitest";
import { createRng, generateCreature } from "@/lib/creature";
import { CARD_FRAMES, FRAME_META, POKEMON_TYPES } from "@/lib/shared/pokemon";
import type { CardFrame, CreatureStyle, PokemonType } from "@/lib/shared/pokemon";

const base = {
  name: "Pyrofel",
  description: "Un zorro de ascuas con cola de llama que salta entre rocas volcánicas.",
  type: "fire" as PokemonType,
  style: "fierce" as CreatureStyle,
  frame: "illustration-rare" as CardFrame,
};

describe("generateCreature", () => {
  it("es determinista: mismos datos → misma criatura", () => {
    expect(generateCreature(base)).toEqual(generateCreature({ ...base }));
  });

  it("cambia si cambia el nombre, el tipo o el acabado", () => {
    const reference = generateCreature(base);
    expect(generateCreature({ ...base, name: "Nyxol" })).not.toEqual(reference);
    expect(generateCreature({ ...base, type: "water" })).not.toEqual(reference);
    expect(generateCreature({ ...base, frame: "gold-secret" })).not.toEqual(reference);
  });

  it("respeta el rango de PS y la rareza de cada acabado", () => {
    for (const frame of CARD_FRAMES) {
      const creature = generateCreature({ ...base, frame });
      const meta = FRAME_META[frame];
      expect(creature.hp).toBeGreaterThanOrEqual(meta.hpRange[0]);
      expect(creature.hp).toBeLessThanOrEqual(meta.hpRange[1]);
      expect(creature.hp % 10).toBe(0);
      expect(creature.rarity).toEqual({ label: meta.rarityLabel, stars: meta.stars });
    }
  });

  it("genera dos ataques con datos coherentes, debilidad y flavor sin placeholders", () => {
    const creature = generateCreature(base);
    expect(creature.moves).toHaveLength(2);
    expect(creature.moves[1].cost).toBeGreaterThanOrEqual(creature.moves[0].cost);
    expect(creature.moves[0].damage).toBeGreaterThanOrEqual(20);
    expect(creature.moves[1].damage).toBeGreaterThanOrEqual(90);
    expect(POKEMON_TYPES).toContain(creature.weakness.type);
    expect(creature.weakness.multiplier).toBe("×2");
    expect(creature.retreat).toBeGreaterThanOrEqual(1);
    expect(creature.retreat).toBeLessThanOrEqual(3);
    expect(creature.flavor).toContain("Pyrofel");
    expect(creature.flavor).not.toMatch(/\{[a-z]+\}/i);
    expect(creature.setCode).toMatch(/^PFX \d{3}\/198$/);
    expect(creature.ability.name.length).toBeGreaterThan(2);
    expect(creature.ability.description.length).toBeLessThan(110);
    for (const move of creature.moves) {
      expect(move.name.length).toBeGreaterThan(3);
      expect(move.description.length).toBeLessThan(110);
    }
  });

  it("cubre los 18 tipos sin lanzar errores", () => {
    for (const type of POKEMON_TYPES) {
      const creature = generateCreature({ ...base, type });
      expect(creature.category.length).toBeGreaterThan(3);
      expect(creature.moves[0].name.length).toBeGreaterThan(3);
    }
  });
});

describe("createRng", () => {
  it("produce valores en [0,1) y reproducibles", () => {
    const a = createRng(123);
    const b = createRng(123);
    for (let i = 0; i < 10; i += 1) {
      const value = a();
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
      expect(value).toBe(b());
    }
  });
});


describe("generateCreature con sal de variación", () => {
  it("sin sal (o sal 0) es igual al resultado original", () => {
    expect(generateCreature({ ...base, salt: 0 })).toEqual(generateCreature(base));
  });

  it("una sal distinta produce otra tirada determinista", () => {
    const first = generateCreature({ ...base, salt: 1 });
    expect(first).toEqual(generateCreature({ ...base, salt: 1 }));
    expect(first).not.toEqual(generateCreature({ ...base, salt: 2 }));
    expect(first.rarity).toEqual(generateCreature(base).rarity);
  });
});
