import { describe, expect, it } from "vitest";
import { crc32 } from "@/lib/crc32";
import { readPngDpi, setPngDpi } from "@/lib/png-dpi";

function chunk(type: string, data: Uint8Array): Uint8Array {
  const typeBytes = new TextEncoder().encode(type);
  const out = new Uint8Array(12 + data.length);
  new DataView(out.buffer).setUint32(0, data.length, false);
  out.set(typeBytes, 4);
  out.set(data, 8);
  const crcInput = new Uint8Array(4 + data.length);
  crcInput.set(typeBytes, 0);
  crcInput.set(data, 4);
  new DataView(out.buffer).setUint32(8 + data.length, crc32(crcInput), false);
  return out;
}

function tinyPng(): Uint8Array {
  const signature = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = chunk("IHDR", new Uint8Array([0, 0, 0, 1, 0, 0, 0, 1, 8, 6, 0, 0, 0]));
  const idat = chunk("IDAT", new Uint8Array([1, 2, 3, 4, 5]));
  const iend = chunk("IEND", new Uint8Array([]));
  return new Uint8Array([...signature, ...ihdr, ...idat, ...iend]);
}

describe("setPngDpi / readPngDpi", () => {
  it("inserta el chunk pHYs antes de IDAT con 300 DPI", () => {
    const original = tinyPng();
    expect(readPngDpi(original)).toBeNull();
    const withDpi = setPngDpi(original, 300);
    expect(withDpi.length).toBe(original.length + 21); // 12 cabecera + 9 datos
    expect(readPngDpi(withDpi)).toBe(300);
    const text = new TextDecoder("latin1").decode(withDpi);
    expect(text.indexOf("pHYs")).toBeGreaterThan(-1);
    expect(text.indexOf("pHYs")).toBeLessThan(text.indexOf("IDAT"));
  });

  it("reemplaza un pHYs existente sin duplicarlo", () => {
    const once = setPngDpi(tinyPng(), 150);
    expect(readPngDpi(once)).toBe(150);
    const twice = setPngDpi(once, 300);
    expect(readPngDpi(twice)).toBe(300);
    expect(twice.length).toBe(once.length);
    expect(new TextDecoder("latin1").decode(twice).split("pHYs").length - 1).toBe(1);
  });

  it("rechaza archivos que no son PNG", () => {
    expect(() => setPngDpi(new TextEncoder().encode("no soy un png"))).toThrow(/PNG/);
    expect(readPngDpi(new Uint8Array([1, 2, 3]))).toBeNull();
  });
});
