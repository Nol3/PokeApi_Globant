import { renderCreationCardPng } from "./card-render";
import { extensionFromMime, slugify } from "./download";
import { zipBlob, type ZipEntry } from "./zip";
import type { CreationView } from "./shared/types";
import type { Locale } from "./i18n/dictionary";

async function fetchArtwork(creation: CreationView): Promise<{ bytes: Uint8Array; ext: string }> {
  const source = creation.imageDataUrl ?? creation.imageUrl;
  const response = await fetch(source, { cache: "force-cache" });
  if (!response.ok) throw new Error(`No se pudo descargar la ilustración de ${creation.name}.`);
  const blob = await response.blob();
  const mime = blob.type || "image/png";
  return { bytes: new Uint8Array(await blob.arrayBuffer()), ext: extensionFromMime(mime) };
}

/**
 * Empaqueta un set en ZIP: cartas renderizadas en PNG (1260×1760), ilustraciones
 * originales, manifiesto set.json y LEEME.txt. Todo en el navegador.
 */
export async function buildSetZip(
  setName: string,
  creations: CreationView[],
  onProgress?: (done: number, total: number) => void,
  locale: Locale = "es",
): Promise<Blob> {
  const ordered = [...creations].sort((a, b) => (a.set?.index ?? 0) - (b.set?.index ?? 0));
  if (ordered.length === 0) throw new Error("El set no tiene cartas que exportar.");
  await document.fonts?.ready;

  const entries: ZipEntry[] = [];
  const manifest = {
    generator: "PokéForge AI",
    setName,
    size: ordered.length,
    exportedAt: new Date().toISOString(),
    cards: [] as Array<Record<string, unknown>>,
  };

  for (let index = 0; index < ordered.length; index += 1) {
    const creation = ordered[index];
    const number = String(index + 1).padStart(3, "0");
    const slug = slugify(creation.name) || `carta-${number}`;
    const png = await renderCreationCardPng(creation, { scale: 2, locale });
    entries.push({
      name: `cartas/${number}-${slug}.png`,
      data: new Uint8Array(await png.arrayBuffer()),
    });
    const art = await fetchArtwork(creation);
    entries.push({ name: `ilustraciones/${number}-${slug}.${art.ext}`, data: art.bytes });
    manifest.cards.push({
      number,
      id: creation.id,
      name: creation.name,
      type: creation.type,
      style: creation.style,
      frame: creation.frame,
      hp: creation.creature.hp,
      category: creation.creature.category,
      ability: creation.creature.ability,
      moves: creation.creature.moves,
      weakness: creation.creature.weakness,
      retreat: creation.creature.retreat,
      flavor: creation.creature.flavor,
      setCode: creation.creature.setCode,
      description: creation.description,
    });
    onProgress?.(index + 1, ordered.length);
  }

  entries.push({
    name: "set.json",
    data: new TextEncoder().encode(JSON.stringify(manifest, null, 2)),
  });
  entries.push({
    name: "LEEME.txt",
    data: new TextEncoder().encode(
      [
        `Set «${setName}» — ${ordered.length} cartas`,
        "Generado con PokéForge AI.",
        "",
        "Contenido:",
        "- cartas/: cada carta en PNG a 1260 × 1760 px (escala 2× del render de pantalla).",
        "- ilustraciones/: arte original de cada criatura (el archivo tal como lo generó el proveedor).",
        "- set.json: ficha completa de cada carta (PS, habilidad, ataques, debilidad, flavor).",
        "",
        "Para imprimir en tamaño real (63 × 88 mm) usa el «Paquete de impresión» de cada carta:",
        "incluye PNG a 300 DPI con sangrado, hoja A4 con marcas de corte y dorso.",
        "",
        "Proyecto de fans sin afiliación con Nintendo, Creatures, GAME FREAK ni The Pokémon Company.",
      ].join("\n"),
    ),
  });

  return zipBlob(entries);
}
