import { renderCreationCardPng, resolveDisplayFont } from "./card-render";
import { slugify } from "./download";
import { buildPrintSheetPdf } from "./pdf-lite";
import { setPngDpi } from "./png-dpi";
import { zipBlob, type ZipEntry } from "./zip";
import type { CreationView } from "./shared/types";
import type { Locale } from "./i18n/dictionary";

const TRIM_W = 750; // 63 mm @ 300 dpi (aprox.)
const TRIM_H = 1050; // 88 mm @ 300 dpi (aprox.)
const PRINT_DPI = 300;

type Drawable = ImageBitmap | HTMLImageElement;

async function loadDrawable(blob: Blob): Promise<Drawable> {
  if (typeof createImageBitmap === "function") {
    try {
      return await createImageBitmap(blob);
    } catch {
      /* fallback a <img> */
    }
  }
  const url = URL.createObjectURL(blob);
  try {
    return await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error("No se pudo preparar la carta para impresión."));
      image.src = url;
    });
  } finally {
    window.setTimeout(() => URL.revokeObjectURL(url), 4000);
  }
}

function makeCanvas(width: number, height: number): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Este navegador no permite preparar el paquete de impresión.");
  return { canvas, ctx };
}

function drawCover(
  ctx: CanvasRenderingContext2D,
  image: Drawable,
  width: number,
  height: number,
  bias = 0.5,
): void {
  const iw = "naturalWidth" in image ? image.naturalWidth : image.width;
  const ih = "naturalHeight" in image ? image.naturalHeight : image.height;
  const scale = Math.max(width / iw, height / ih);
  const dw = iw * scale;
  const dh = ih * scale;
  ctx.drawImage(image, (width - dw) / 2, (height - dh) * bias, dw, dh);
}

async function canvasBytes(canvas: HTMLCanvasElement, mime: string, quality?: number): Promise<Uint8Array> {
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, mime, quality));
  if (!blob) throw new Error("No se pudo renderizar el archivo de impresión.");
  return new Uint8Array(await blob.arrayBuffer());
}

/** Dibuja el dorso oficial (750×1050 por defecto) en un canvas listo para PNG o impresión. */
export function renderCardBackCanvas(
  width: number,
  height: number,
  locale: Locale = "es",
): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(width, height);
  const gradient = ctx.createLinearGradient(0, 0, width, height);
  gradient.addColorStop(0, "#0a1024");
  gradient.addColorStop(0.55, "#141033");
  gradient.addColorStop(1, "#2a1035");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);

  const glow = ctx.createRadialGradient(width / 2, height * 0.42, 20, width / 2, height * 0.42, width * 0.62);
  glow.addColorStop(0, "rgba(147, 197, 253, 0.28)");
  glow.addColorStop(0.5, "rgba(217, 70, 239, 0.16)");
  glow.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  ctx.save();
  ctx.globalAlpha = 0.18;
  ctx.fillStyle = "#ffffff";
  for (let y = 26; y < height; y += 28) {
    for (let x = 26; x < width; x += 28) {
      ctx.beginPath();
      ctx.arc(x, y, 1.1, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  const frameGradient = ctx.createLinearGradient(0, 0, width, height);
  frameGradient.addColorStop(0, "#fbbf24");
  frameGradient.addColorStop(0.5, "#fb7185");
  frameGradient.addColorStop(1, "#a78bfa");
  ctx.lineWidth = 8;
  ctx.strokeStyle = frameGradient;
  ctx.beginPath();
  ctx.roundRect(46, 46, width - 92, height - 92, 36);
  ctx.stroke();
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = "rgba(255,255,255,0.22)";
  ctx.beginPath();
  ctx.roundRect(68, 68, width - 136, height - 136, 24);
  ctx.stroke();

  // Emblema central: anillo + rombo + destello
  const cx = width / 2;
  const cy = height * 0.4;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(Math.PI / 4);
  const emblem = ctx.createLinearGradient(-95, -95, 95, 95);
  emblem.addColorStop(0, "#fde68a");
  emblem.addColorStop(0.5, "#fb7185");
  emblem.addColorStop(1, "#a78bfa");
  ctx.fillStyle = emblem;
  ctx.beginPath();
  ctx.roundRect(-88, -88, 176, 176, 34);
  ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(Math.PI / 4);
  ctx.fillStyle = "#0b1024";
  ctx.beginPath();
  ctx.roundRect(-62, -62, 124, 124, 22);
  ctx.fill();
  ctx.restore();

  // Destello de cuatro puntas
  ctx.fillStyle = "#fde68a";
  ctx.beginPath();
  const spikes = 4;
  const outer = 40;
  const inner = 12;
  for (let i = 0; i < spikes * 2; i += 1) {
    const radius = i % 2 === 0 ? outer : inner;
    const angle = (i * Math.PI) / spikes - Math.PI / 2;
    const px = cx + Math.cos(angle) * radius;
    const py = cy + Math.sin(angle) * radius;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();

  const displayFont = resolveDisplayFont();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#ffffff";
  ctx.font = `800 64px ${displayFont}`;
  ctx.fillText("PokéForge", cx, height * 0.63);
  ctx.fillStyle = "#fcd34d";
  ctx.font = `600 26px ${displayFont}`;
  ctx.fillText(locale === "en" ? "COLLECTIBLE CARD" : "CARTA COLECCIONABLE", cx, height * 0.705);
  ctx.fillStyle = "rgba(226,232,240,0.85)";
  ctx.font = `500 26px ${displayFont}`;
  ctx.fillText(
    locale === "en" ? "Forge impossible creatures" : "Forja criaturas imposibles",
    cx,
    height * 0.78,
  );

  return canvas;
}

export interface PrintPackage {
  blob: Blob;
  fileName: string;
  /** Resumen para toasts: tamaño del ZIP y medidas incluidas. */
  specs: string;
}

/**
 * Genera el paquete de impresión de una carta en el navegador:
 * PNG con sangrado y 300 DPI, PNG de recorte, hoja A4 con marcas de corte,
 * dorso a 300 DPI y LEEME.txt con instrucciones. Todo dentro de un ZIP.
 */
export async function buildPrintPackage(
  creation: CreationView,
  locale: Locale = "es",
): Promise<PrintPackage> {
  await document.fonts?.ready;
  const slug = slugify(creation.name) || "criatura";
  const cardBlob = await renderCreationCardPng(creation, { scale: 2.5, locale });
  const card = await loadDrawable(cardBlob);

  // 1) Versión con sangrado: 825×1125 px (2,75×3,75 in a 300 ppp), cubriendo toda la superficie.
  const bleedW = 825;
  const bleedH = 1125;
  const bleed = makeCanvas(bleedW, bleedH);
  bleed.ctx.fillStyle = "#080d1b";
  bleed.ctx.fillRect(0, 0, bleedW, bleedH);
  drawCover(bleed.ctx, card, bleedW, bleedH, 0.5);
  const bleedPng = setPngDpi(await canvasBytes(bleed.canvas, "image/png"), PRINT_DPI);

  // 2) Versión de recorte: 750×1050 px (63×88 mm a 300 ppp).
  const trim = makeCanvas(TRIM_W, TRIM_H);
  trim.ctx.fillStyle = "#080d1b";
  trim.ctx.fillRect(0, 0, TRIM_W, TRIM_H);
  drawCover(trim.ctx, card, TRIM_W, TRIM_H, 0.5);
  const trimPng = setPngDpi(await canvasBytes(trim.canvas, "image/png"), PRINT_DPI);

  // 3) Hoja A4 con la carta a tamaño real (JPEG dentro del PDF).
  const jpeg = await canvasBytes(trim.canvas, "image/jpeg", 0.94);
  const pdf = buildPrintSheetPdf({ jpeg, pxWidth: TRIM_W, pxHeight: TRIM_H });

  // 4) Dorso y instrucciones.
  const backPng = setPngDpi(await canvasBytes(renderCardBackCanvas(TRIM_W, TRIM_H, locale), "image/png"), PRINT_DPI);
  const readme = [
    `Paquete de impresión — ${creation.name} (PokéForge AI)`,
    "",
    "Archivos incluidos:",
    `1. carta-${slug}-sangrado-825x1125-300dpi.png`,
    "   Tamaño con sangrado: 2,75 × 3,75 in (69,85 × 95,25 mm) a 300 DPI.",
    "   El área de recorte final es 2,5 × 3,5 in (63,5 × 88,9 mm) centrada.",
    `2. carta-${slug}-recorte-750x1050-300dpi.png`,
    "   Carta final sin sangrado: 2,5 × 3,5 in (63,5 × 88,9 mm) a 300 DPI.",
    `3. hoja-impresion-A4-${slug}.pdf`,
    "   Hoja A4 con la carta a tamaño real (63 × 88 mm) y marcas de corte.",
    "   Imprímela al 100 % (tamaño real, sin «ajustar a página»).",
    "4. dorso-750x1050-300dpi.png",
    "   Dorso genérico PokéForge para imprimir a doble cara (volteo por el borde largo).",
    "",
    "Consejos:",
    "- Papel recomendado: 250–300 g/m² con acabado mate o satinado.",
    "- Si tu impresora no imprime hasta el borde, usa el archivo con sangrado en una imprenta.",
    "- Comprueba la escala midiendo la carta impresa: debe medir 63 × 88 mm.",
    "",
    "El PNG incluye metadatos pHYs de 300 DPI. Proyecto de fans sin afiliación con Nintendo,",
    "Creatures, GAME FREAK ni The Pokémon Company.",
  ].join("\n");

  const entries: ZipEntry[] = [
    { name: `carta-${slug}-sangrado-825x1125-300dpi.png`, data: bleedPng },
    { name: `carta-${slug}-recorte-750x1050-300dpi.png`, data: trimPng },
    { name: `hoja-impresion-A4-${slug}.pdf`, data: pdf },
    { name: "dorso-750x1050-300dpi.png", data: backPng },
    { name: "LEEME.txt", data: new TextEncoder().encode(readme) },
  ];

  const blob = zipBlob(entries);
  return {
    blob,
    fileName: `${slug}-paquete-impresion.zip`,
    specs: `${(blob.size / 1024 / 1024).toFixed(1)} MB · 825×1125 con sangrado, 750×1050 de recorte, PDF A4 y dorso · 300 DPI`,
  };
}

export const PRINT_SPECS = {
  trimPx: [TRIM_W, TRIM_H] as const,
  bleedPx: [825, 1125] as const,
  dpi: PRINT_DPI,
  trimMm: [63, 88] as const,
};
