import { crc32 } from "./crc32";

const PNG_SIGNATURE = [137, 80, 78, 71, 13, 10, 26, 10];
const encoder = new TextEncoder();

function be32(value: number): Uint8Array {
  const out = new Uint8Array(4);
  new DataView(out.buffer).setUint32(0, value >>> 0, false);
  return out;
}

function makeChunk(type: string, data: Uint8Array): Uint8Array {
  const typeBytes = encoder.encode(type);
  const chunk = new Uint8Array(12 + data.length);
  chunk.set(be32(data.length), 0);
  chunk.set(typeBytes, 4);
  chunk.set(data, 8);
  const crcInput = new Uint8Array(4 + data.length);
  crcInput.set(typeBytes, 0);
  crcInput.set(data, 4);
  chunk.set(be32(crc32(crcInput)), 8 + data.length);
  return chunk;
}

function readChunks(bytes: Uint8Array): Array<{ type: string; start: number; end: number; dataStart: number; dataEnd: number }> {
  const chunks: Array<{ type: string; start: number; end: number; dataStart: number; dataEnd: number }> = [];
  let offset = 8;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  while (offset + 12 <= bytes.length) {
    const length = view.getUint32(offset, false);
    const type = String.fromCharCode(bytes[offset + 4], bytes[offset + 5], bytes[offset + 6], bytes[offset + 7]);
    const dataStart = offset + 8;
    const dataEnd = dataStart + length;
    const end = dataEnd + 4;
    if (end > bytes.length) break;
    chunks.push({ type, start: offset, end, dataStart, dataEnd });
    offset = end;
    if (type === "IEND") break;
  }
  return chunks;
}

function isPng(bytes: Uint8Array): boolean {
  if (bytes.length < 8) return false;
  return PNG_SIGNATURE.every((value, index) => bytes[index] === value);
}

/** Devuelve el DPI almacenado en el chunk pHYs (o null si no existe). */
export function readPngDpi(pngBytes: Uint8Array): number | null {
  if (!isPng(pngBytes)) return null;
  const view = new DataView(pngBytes.buffer, pngBytes.byteOffset, pngBytes.byteLength);
  for (const chunk of readChunks(pngBytes)) {
    if (chunk.type === "pHYs" && chunk.dataEnd - chunk.dataStart === 9) {
      const ppuX = view.getUint32(chunk.dataStart, false);
      const unit = pngBytes[chunk.dataStart + 8];
      if (unit === 1) return Math.round(ppuX * 0.0254);
    }
  }
  return null;
}

/**
 * Escribe (o reemplaza) el chunk pHYs de un PNG para declarar sus DPI.
 * Imprescindible para que una imprenta o programa de diseño sepa que
 * 750×1050 px equivalen a 63×88 mm a 300 ppp.
 */
export function setPngDpi(pngBytes: Uint8Array, dpi = 300): Uint8Array {
  if (!isPng(pngBytes)) throw new Error("El archivo no es un PNG válido.");
  const chunks = readChunks(pngBytes);
  const idat = chunks.find((chunk) => chunk.type === "IDAT");
  if (!idat) throw new Error("El PNG no tiene datos de imagen (IDAT).");

  const ppm = Math.round(dpi / 0.0254);
  const physData = new Uint8Array(9);
  const dataView = new DataView(physData.buffer);
  dataView.setUint32(0, ppm, false);
  dataView.setUint32(4, ppm, false);
  physData[8] = 1; // unidad: metro
  const physChunk = makeChunk("pHYs", physData);

  const kept: Uint8Array[] = [];
  for (const chunk of chunks) {
    if (chunk.type === "pHYs") continue; // se reemplaza
    if (chunk.type === "IDAT" && !kept.some((part) => part === physChunk)) {
      kept.push(physChunk);
    }
    kept.push(pngBytes.subarray(chunk.start, chunk.end));
  }

  // Copia la firma + trozos; conserva bytes finales no reconocidos (si los hubiera).
  const tailStart = chunks.length ? chunks[chunks.length - 1].end : 8;
  const tail = pngBytes.subarray(tailStart);
  const total = 8 + kept.reduce((sum, part) => sum + part.length, 0) + tail.length;
  const output = new Uint8Array(total);
  output.set(PNG_SIGNATURE, 0);
  let cursor = 8;
  for (const part of kept) {
    output.set(part, cursor);
    cursor += part.length;
  }
  output.set(tail, cursor);
  return output;
}
