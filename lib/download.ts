import type { CreationView } from "./shared/types";

export function slugify(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
}

export function extensionFromMime(mime: string): string {
  if (mime.includes("svg")) return "svg";
  if (mime.includes("png")) return "png";
  if (mime.includes("webp")) return "webp";
  if (mime.includes("gif")) return "gif";
  return "jpg";
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.rel = "noopener";
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 2000);
}

/**
 * Descarga la ilustración original desde el mismo origen (o desde su data URL),
 * evitando bloqueos CORS: nunca se descarga directamente la URL del proveedor.
 */
export async function downloadIllustration(creation: CreationView): Promise<void> {
  const source = creation.imageDataUrl ?? creation.imageUrl;
  let blob: Blob;
  if (source.startsWith("data:")) {
    const response = await fetch(source);
    blob = await response.blob();
  } else {
    const response = await fetch(source, { cache: "force-cache" });
    if (!response.ok) {
      throw new Error("No se pudo descargar la ilustración.");
    }
    blob = await response.blob();
  }
  const mime = blob.type || creation.imageDataUrl?.slice(5).split(";")[0] || "image/png";
  downloadBlob(
    blob,
    `${slugify(creation.name) || "criatura"}-pokeforge.${extensionFromMime(mime)}`,
  );
}

export async function copyShareLink(creation: CreationView): Promise<string> {
  const url = `${window.location.origin}/c/${creation.id}`;
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(url);
    return url;
  }
  throw new Error("El portapapeles no está disponible en este navegador.");
}
