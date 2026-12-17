import { describe, expect, it } from "vitest";
import {
  extractPalette,
  rgbToHex,
  rgbToHsl,
  suggestTypeFromRgb,
} from "@/lib/image-reference";

describe("suggestTypeFromRgb", () => {
  it("asigna tipos coherentes con los tonos dominantes", () => {
    expect(suggestTypeFromRgb(220, 30, 20)).toBe("fire");
    expect(suggestTypeFromRgb(40, 170, 60)).toBe("grass");
    expect(suggestTypeFromRgb(30, 90, 220)).toBe("water");
    expect(suggestTypeFromRgb(245, 220, 30)).toBe("electric");
    expect(suggestTypeFromRgb(240, 240, 245)).toBe("ice");
    expect(suggestTypeFromRgb(18, 18, 22)).toBe("ghost");
    expect(suggestTypeFromRgb(130, 130, 132)).toBe("normal");
  });

  it("convierte colores a hex y HSL de forma estable", () => {
    expect(rgbToHex(255, 0, 128)).toBe("#FF0080");
    expect(rgbToHex(300, -5, 12.6)).toBe("#FF000D");
    const [h, s, l] = rgbToHsl(255, 0, 0);
    expect(h).toBe(0);
    expect(s).toBe(1);
    expect(l).toBe(0.5);
  });
});

describe("extractPalette", () => {
  it("devuelve los colores dominantes ignorando píxeles transparentes", () => {
    const pixels: number[] = [];
    const add = (r: number, g: number, b: number, a: number, times = 1) => {
      for (let i = 0; i < times; i += 1) pixels.push(r, g, b, a);
    };
    add(230, 40, 30, 255, 30); // rojo dominante
    add(20, 60, 220, 255, 15); // azul
    add(10, 10, 10, 0, 200); // transparente: se ignora
    add(240, 240, 240, 255, 5);
    const palette = extractPalette(new Uint8ClampedArray(pixels), 2);
    expect(palette).toHaveLength(2);
    expect(palette[0]).toBe("#E6281E");
    expect(palette[1]).toBe("#143CDC");
  });

  it("devuelve una lista vacía si no hay píxeles opacos", () => {
    expect(extractPalette(new Uint8ClampedArray([0, 0, 0, 0, 1, 1, 1, 0]))).toEqual([]);
  });
});
