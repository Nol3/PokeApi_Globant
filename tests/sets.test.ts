import { describe, expect, it } from "vitest";
import { buildSetBriefs, pickSetTypes, setCodePrefix, SET_SIZE } from "@/lib/sets";

const base = {
  theme: "espíritus del bosque de otoño",
  setName: "Guardianes del Roble",
  style: "mystical" as const,
  frame: "illustration-rare" as const,
};

describe("buildSetBriefs", () => {
  it("crea 4 criaturas con estilo y acabado comunes, índice correlativo y nombres únicos", () => {
    const briefs = buildSetBriefs(base);
    expect(briefs).toHaveLength(SET_SIZE);
    expect(briefs.map((brief) => brief.index)).toEqual([0, 1, 2, 3]);
    expect(new Set(briefs.map((brief) => brief.name)).size).toBe(4);
    for (const brief of briefs) {
      expect(brief.style).toBe("mystical");
      expect(brief.frame).toBe("illustration-rare");
      expect(brief.description.length).toBeGreaterThan(20);
      expect(brief.description.length).toBeLessThanOrEqual(400);
      expect(brief.description).toContain("Guardianes del Roble");
    }
  });

  it("es determinista y cambia con el tema o el nombre del set", () => {
    expect(buildSetBriefs(base)).toEqual(buildSetBriefs({ ...base }));
    expect(buildSetBriefs({ ...base, theme: "volcanes de ceniza" })).not.toEqual(buildSetBriefs(base));
    expect(buildSetBriefs({ ...base, setName: "Otro Nombre" })).not.toEqual(buildSetBriefs(base));
  });

  it("reparte 4 tipos distintos según las palabras clave del tema", () => {
    expect(pickSetTypes("espíritus del bosque")).toEqual(["grass", "bug", "fairy", "dark"]);
    expect(pickSetTypes("dragones de tormenta")).toEqual(["electric", "flying", "dragon", "water"]);
    expect(new Set(pickSetTypes("un tema raro sin pistas")).size).toBe(4);
  });
});

describe("setCodePrefix", () => {
  it("usa las 3 primeras letras significativas en mayúsculas", () => {
    expect(setCodePrefix("Guardianes del Roble")).toBe("GUA");
    expect(setCodePrefix("Êxodo 2")).toBe("EXO");
    expect(setCodePrefix("!!!")).toBe("SET");
  });
});
