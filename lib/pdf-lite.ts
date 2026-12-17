const encoder = new TextEncoder();

function ascii(text: string): Uint8Array {
  // PDF literal string: solo ASCII y escapes básicos.
  const safe = text.replace(/[^\x20-\x7e]/g, " ").replace(/([()\\])/g, "\\$1");
  return encoder.encode(safe);
}

function join(parts: Uint8Array[]): Uint8Array {
  const total = parts.reduce((sum, part) => sum + part.length, 0);
  const out = new Uint8Array(total);
  let cursor = 0;
  for (const part of parts) {
    out.set(part, cursor);
    cursor += part.length;
  }
  return out;
}

export interface PrintSheetOptions {
  /** JPEG de la carta (750×1050 recomendado). */
  jpeg: Uint8Array;
  pxWidth: number;
  pxHeight: number;
  cardWidthMm?: number;
  cardHeightMm?: number;
  title?: string;
}

/**
 * Genera una hoja A4 (595,28 × 841,89 pt) con la carta al tamaño real
 * (63 × 88 mm por defecto) centrada, marcas de corte y una nota de impresión.
 * PDF 1.4 mínimo, sin dependencias.
 */
export function buildPrintSheetPdf(options: PrintSheetOptions): Uint8Array {
  const pageW = 595.28;
  const pageH = 841.89;
  const mmToPt = 72 / 25.4;
  const cardW = (options.cardWidthMm ?? 63) * mmToPt;
  const cardH = (options.cardHeightMm ?? 88) * mmToPt;
  const x = (pageW - cardW) / 2;
  const y = (pageH - cardH) / 2 + 14; // ligeramente por encima del centro
  const mark = 12;
  const gap = 6;
  const marks = [
    // esquina inferior izquierda
    `${(x - gap - mark).toFixed(2)} ${y.toFixed(2)} m ${(x - gap).toFixed(2)} ${y.toFixed(2)} l`,
    `${x.toFixed(2)} ${(y - gap - mark).toFixed(2)} m ${x.toFixed(2)} ${(y - gap).toFixed(2)} l`,
    // esquina inferior derecha
    `${(x + cardW + gap).toFixed(2)} ${y.toFixed(2)} m ${(x + cardW + gap + mark).toFixed(2)} ${y.toFixed(2)} l`,
    `${(x + cardW).toFixed(2)} ${(y - gap - mark).toFixed(2)} m ${(x + cardW).toFixed(2)} ${(y - gap).toFixed(2)} l`,
    // esquina superior izquierda
    `${(x - gap - mark).toFixed(2)} ${(y + cardH).toFixed(2)} m ${(x - gap).toFixed(2)} ${(y + cardH).toFixed(2)} l`,
    `${x.toFixed(2)} ${(y + cardH + gap).toFixed(2)} m ${x.toFixed(2)} ${(y + cardH + gap + mark).toFixed(2)} l`,
    // esquina superior derecha
    `${(x + cardW + gap).toFixed(2)} ${(y + cardH).toFixed(2)} m ${(x + cardW + gap + mark).toFixed(2)} ${(y + cardH).toFixed(2)} l`,
    `${(x + cardW).toFixed(2)} ${(y + cardH + gap).toFixed(2)} m ${(x + cardW).toFixed(2)} ${(y + cardH + gap + mark).toFixed(2)} l`,
  ].join(" ");

  const title = options.title ?? "PokeForge AI - Hoja de impresion 1:1 (63 x 88 mm)";
  const line1 = "Imprime al 100% (tamano real, sin ajustar a pagina) en papel de 250-300 g/m2.";
  const line2 = "Las marcas grises indican donde cortar. Dorso opcional: imprime el PNG del dorso en la cara trasera.";
  const content = [
    "q",
    `${cardW.toFixed(2)} 0 0 ${cardH.toFixed(2)} ${x.toFixed(2)} ${y.toFixed(2)} cm`,
    "/Im0 Do",
    "Q",
    "0.55 0.55 0.55 RG 0.5 w",
    marks,
    "S",
    "BT",
    "/F1 11 Tf",
    "0 0 0 rg",
    `56 ${(pageH - 54).toFixed(2)} Td`,
    `(${title.replace(/[^\x20-\x7e]/g, " ").replace(/([()\\])/g, "\\$1")}) Tj`,
    "ET",
    "BT",
    "/F1 9 Tf",
    "0.2 0.2 0.2 rg",
    `56 ${(pageH - 70).toFixed(2)} Td`,
    `(${line1.replace(/([()\\])/g, "\\$1")}) Tj`,
    "0 -13 Td",
    `(${line2.replace(/([()\\])/g, "\\$1")}) Tj`,
    "ET",
  ].join("\n");

  const contentBytes = encoder.encode(content);
  const imageHeader = encoder.encode(
    `<< /Type /XObject /Subtype /Image /Width ${options.pxWidth} /Height ${options.pxHeight} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${options.jpeg.length} >>\nstream\n`,
  );
  const imageFooter = encoder.encode("\nendstream");

  const objects: Uint8Array[] = [
    encoder.encode("<< /Type /Catalog /Pages 2 0 R >>"),
    encoder.encode("<< /Type /Pages /Kids [3 0 R] /Count 1 >>"),
    encoder.encode(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageW} ${pageH}] /Resources << /XObject << /Im0 5 0 R >> /Font << /F1 4 0 R >> >> /Contents 6 0 R >>`,
    ),
    encoder.encode("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>"),
    join([imageHeader, options.jpeg, imageFooter]),
    join([
      encoder.encode(`<< /Length ${contentBytes.length} >>\nstream\n`),
      contentBytes,
      encoder.encode("\nendstream"),
    ]),
  ];

  const parts: Uint8Array[] = [encoder.encode("%PDF-1.4\n%\xe2\xe3\xcf\xd3\n")];
  let offset = parts[0].length;
  const offsets: number[] = [];
  objects.forEach((body, index) => {
    offsets.push(offset);
    const prefix = encoder.encode(`${index + 1} 0 obj\n`);
    const suffix = encoder.encode("\nendobj\n");
    parts.push(prefix, body, suffix);
    offset += prefix.length + body.length + suffix.length;
  });

  const xrefOffset = offset;
  let xref = `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const value of offsets) {
    xref += `${String(value).padStart(10, "0")} 00000 n \n`;
  }
  xref += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
  parts.push(encoder.encode(xref));

  return join(parts);
}

export { ascii as pdfAscii };
