import type { CreationMeta } from "./store/types";
import type { CreationView } from "../shared/types";

/** Convierte un registro del almacén en la vista pública que consume el cliente. */
export function toCreationView(
  meta: CreationMeta,
  options?: { imageDataUrl?: string },
): CreationView {
  return {
    id: meta.id,
    createdAt: meta.createdAt,
    ownerId: meta.ownerId,
    name: meta.name,
    type: meta.type,
    style: meta.style,
    frame: meta.frame,
    description: meta.description,
    prompt: meta.prompt,
    creature: meta.creature,
    provider: meta.provider,
    model: meta.model,
    latencyMs: meta.latencyMs,
    likes: meta.likes,
    liked: meta.liked,
    imageUrl:
      meta.variationSalt > 0
        ? `/api/creations/${meta.id}/image?v=${meta.variationSalt}`
        : `/api/creations/${meta.id}/image`,
    reference: meta.reference ?? null,
    set: meta.set ?? null,
    source: meta.source ?? "studio",
    ...(options?.imageDataUrl ? { imageDataUrl: options.imageDataUrl } : {}),
  };
}

/** Nombre de fichero seguro para descargas. */
export function downloadFileName(name: string, id: string, extension: string): string {
  const slug = name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
  return `${slug || `criatura-${id.slice(0, 8)}`}-pokeforge.${extension}`;
}

export function extensionForMime(mime: string): string {
  if (mime.includes("svg")) return "svg";
  if (mime.includes("png")) return "png";
  if (mime.includes("webp")) return "webp";
  if (mime.includes("gif")) return "gif";
  return "jpg";
}
