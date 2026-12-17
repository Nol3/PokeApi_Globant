import type { PokemonType } from "./shared/pokemon";

export interface PreparedReference {
  /** Imagen reducida (máx. 1024 px de lado) en data URL JPEG. */
  dataUrl: string;
  mime: "image/jpeg";
  width: number;
  height: number;
  palette: string[];
  typeHint: PokemonType;
}

export const REFERENCE_MAX_INPUT_BYTES = 12 * 1024 * 1024;
export const REFERENCE_MAX_SIDE = 1024;

export function rgbToHex(r: number, g: number, b: number): string {
  const to = (value: number) =>
    Math.max(0, Math.min(255, Math.round(value)))
      .toString(16)
      .padStart(2, "0");
  return `#${to(r)}${to(g)}${to(b)}`.toUpperCase();
}

export function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "");
  const value = Number.parseInt(clean, 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

/** HSL con h en [0, 360), s y l en [0, 1]. */
export function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  const delta = max - min;
  if (delta === 0) return [0, 0, l];
  const s = l > 0.5 ? delta / (2 - max - min) : delta / (max + min);
  let h: number;
  if (max === rn) h = ((gn - bn) / delta) % 6;
  else if (max === gn) h = (bn - rn) / delta + 2;
  else h = (rn - gn) / delta + 4;
  h *= 60;
  if (h < 0) h += 360;
  return [h, s, l];
}

/** Sugiere un tipo elemental a partir del color dominante de la foto. */
export function suggestTypeFromRgb(r: number, g: number, b: number): PokemonType {
  const [h, , l] = rgbToHsl(r, g, b);
  const chroma = (Math.max(r, g, b) - Math.min(r, g, b)) / 255;
  if (chroma < 0.1) {
    if (l >= 0.78) return "ice";
    if (l <= 0.2) return "ghost";
    if (l <= 0.42) return "steel";
    return "normal";
  }
  if (h >= 345 || h < 20) return "fire";
  if (h < 45) return l < 0.5 ? "ground" : "fire";
  if (h < 70) return "electric";
  if (h < 165) return "grass";
  if (h < 200) return l > 0.6 ? "ice" : "water";
  if (h < 255) return "water";
  if (h < 290) return "poison";
  if (h < 320) return "psychic";
  return "fairy";
}

/**
 * Extrae hasta `count` colores dominantes de un buffer RGBA (p. ej. el
 * ImageData de un canvas reducido). Función pura y testeable.
 */
export function extractPalette(rgba: Uint8ClampedArray, count = 5): string[] {
  const buckets = new Map<number, { r: number; g: number; b: number; n: number }>();
  const step = Math.max(1, Math.floor(rgba.length / 4 / 4096));
  for (let i = 0; i < rgba.length; i += 4 * step) {
    const a = rgba[i + 3];
    if (a < 128) continue;
    const r = rgba[i];
    const g = rgba[i + 1];
    const b = rgba[i + 2];
    const key = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4);
    const entry = buckets.get(key);
    if (entry) {
      entry.r += r;
      entry.g += g;
      entry.b += b;
      entry.n += 1;
    } else {
      buckets.set(key, { r, g, b, n: 1 });
    }
  }
  const sorted = [...buckets.values()].sort((a, b) => b.n - a.n);
  const palette: string[] = [];
  for (const bucket of sorted) {
    const hex = rgbToHex(bucket.r / bucket.n, bucket.g / bucket.n, bucket.b / bucket.n);
    if (!palette.includes(hex)) palette.push(hex);
    if (palette.length >= count) break;
  }
  return palette;
}

function loadWithImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("No se pudo leer la foto. Prueba con otra imagen."));
    image.src = src;
  });
}

/**
 * Prepara una foto de referencia en el navegador: valida, reduce a 1024 px,
 * extrae paleta y tipo sugerido y devuelve un data URL JPEG ligero.
 * La imagen original nunca sale del dispositivo tal cual.
 */
export async function prepareReferenceImage(file: File): Promise<PreparedReference> {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    throw new Error("Formato no compatible. Usa JPG, PNG o WebP.");
  }
  if (file.size > REFERENCE_MAX_INPUT_BYTES) {
    throw new Error("La foto pesa demasiado (máximo 12 MB).");
  }

  let source: ImageBitmap | HTMLImageElement;
  try {
    source = typeof createImageBitmap === "function" ? await createImageBitmap(file) : await loadWithImageElement(URL.createObjectURL(file));
  } catch {
    throw new Error("No se pudo leer la foto. Prueba con otra imagen.");
  }

  const sourceWidth = "naturalWidth" in source ? source.naturalWidth : source.width;
  const sourceHeight = "naturalHeight" in source ? source.naturalHeight : source.height;
  if (!sourceWidth || !sourceHeight) throw new Error("La foto no tiene dimensiones válidas.");

  const scale = Math.min(1, REFERENCE_MAX_SIDE / Math.max(sourceWidth, sourceHeight));
  const width = Math.max(16, Math.round(sourceWidth * scale));
  const height = Math.max(16, Math.round(sourceHeight * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Este navegador no permite procesar la foto.");
  ctx.fillStyle = "#0b1020";
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(source as CanvasImageSource, 0, 0, width, height);
  if ("close" in source && typeof source.close === "function") source.close();

  // Muestra reducida 48×48 para extraer la paleta sin coste apreciable.
  const sample = document.createElement("canvas");
  sample.width = 48;
  sample.height = 48;
  const sampleCtx = sample.getContext("2d", { willReadFrequently: true });
  if (!sampleCtx) throw new Error("Este navegador no permite analizar la foto.");
  sampleCtx.drawImage(canvas, 0, 0, 48, 48);
  const palette = extractPalette(sampleCtx.getImageData(0, 0, 48, 48).data, 5);
  const dominant = palette[0] ?? "#808080";
  const [r, g, b] = hexToRgb(dominant);
  const typeHint = suggestTypeFromRgb(r, g, b);
  const dataUrl = canvas.toDataURL("image/jpeg", 0.85);
  if (!dataUrl.startsWith("data:image/jpeg;base64,")) {
    throw new Error("No se pudo comprimir la foto.");
  }

  return { dataUrl, mime: "image/jpeg", width, height, palette, typeHint };
}
