import { describe, expect, it } from "vitest";
import { crc32 } from "@/lib/crc32";
import { bytesToArrayBuffer, createZip } from "@/lib/zip";

describe("crc32", () => {
  it("coincide con el vector estándar IEEE", () => {
    expect(crc32(new TextEncoder().encode("123456789"))).toBe(0xcbf43926);
  });

  it("es sensible a los cambios y devuelve enteros sin signo", () => {
    expect(crc32(new Uint8Array([1, 2, 3]))).not.toBe(crc32(new Uint8Array([1, 2, 4])));
    expect(crc32(new Uint8Array([0xff, 0xfe]))).toBeGreaterThanOrEqual(0);
  });
});

describe("createZip", () => {
  const entries = [
    { name: "cartas/001-pyrofel.png", data: new Uint8Array([137, 80, 78, 71, 1, 2, 3, 4]) },
    { name: "LEEME.txt", data: new TextEncoder().encode("hola set") },
    { name: "set.json", data: new TextEncoder().encode('{"ok":true}') },
  ];
  const zip = createZip(entries);

  it("empieza con la firma local PK\\x03\\x04 y termina con el EOCD", () => {
    expect(Array.from(zip.subarray(0, 4))).toEqual([0x50, 0x4b, 0x03, 0x04]);
    expect(Array.from(zip.subarray(zip.length - 22, zip.length - 18))).toEqual([0x50, 0x4b, 0x05, 0x06]);
  });

  it("registra el número de entradas y los nombres UTF-8 en el directorio central", () => {
    const view = new DataView(zip.buffer, zip.byteOffset, zip.byteLength);
    const eocd = zip.length - 22;
    expect(view.getUint16(eocd + 8, true)).toBe(entries.length);
    expect(view.getUint16(eocd + 10, true)).toBe(entries.length);
    const text = new TextDecoder().decode(zip);
    for (const entry of entries) expect(text).toContain(entry.name);
  });

  it("almacena el CRC y el tamaño sin comprimir correctos de cada entrada", () => {
    const view = new DataView(zip.buffer, zip.byteOffset, zip.byteLength);
    let offset = 0;
    for (const entry of entries) {
      expect(view.getUint32(offset, true)).toBe(0x04034b50);
      expect(view.getUint16(offset + 8, true)).toBe(0); // método STORE
      expect(view.getUint32(offset + 14, true)).toBe(crc32(entry.data));
      expect(view.getUint32(offset + 18, true)).toBe(entry.data.length);
      expect(view.getUint32(offset + 22, true)).toBe(entry.data.length);
      const nameLen = view.getUint16(offset + 26, true);
      offset += 30 + nameLen + entry.data.length;
    }
    expect(offset).toBeLessThan(zip.length);
  });

  it("bytesToArrayBuffer devuelve un ArrayBuffer independiente", () => {
    const source = new Uint8Array([1, 2, 3]);
    const buffer = bytesToArrayBuffer(source);
    source[0] = 9;
    expect(new Uint8Array(buffer)).toEqual(new Uint8Array([1, 2, 3]));
  });
});
