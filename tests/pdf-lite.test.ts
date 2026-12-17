import { describe, expect, it } from "vitest";
import { buildPrintSheetPdf } from "@/lib/pdf-lite";

describe("buildPrintSheetPdf", () => {
  const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4, 0xff, 0xd9]);
  const pdf = buildPrintSheetPdf({ jpeg, pxWidth: 750, pxHeight: 1050, title: "Carta de prueba (1)" });
  const text = new TextDecoder("latin1").decode(pdf);

  it("genera un PDF 1.4 con MediaBox A4 y la imagen JPEG embebida", () => {
    expect(text.startsWith("%PDF-1.4")).toBe(true);
    expect(text).toContain("/MediaBox [0 0 595.28 841.89]");
    expect(text).toContain("/Subtype /Image /Width 750 /Height 1050");
    expect(text).toContain("/Filter /DCTDecode");
    expect(text).toContain("endstream");
    expect(text.trimEnd().endsWith("%%EOF")).toBe(true);
  });

  it("escapa paréntesis en el título y declara la fuente Helvetica", () => {
    expect(text).toContain("Carta de prueba \\(1\\)");
    expect(text).toContain("/BaseFont /Helvetica");
    expect(text).not.toMatch(/[^\x00-\xff]/);
  });

  it("el startxref apunta a la tabla xref real", () => {
    const match = /startxref\s+(\d+)\s+%%EOF/.exec(text);
    expect(match).not.toBeNull();
    const offset = Number(match?.[1]);
    expect(text.slice(offset, offset + 4)).toBe("xref");
    expect(text).toContain("trailer");
    expect(text).toContain("/Root 1 0 R");
  });
});
