import type { Metadata } from "next";
import { notFound } from "next/navigation";
import HomeClient from "@/components/pokeforge/HomeClient";
import { EXAMPLE_CREATIONS } from "@/lib/examples";
import { creationIdSchema } from "@/lib/validation";
import { getStore } from "@/lib/server/store";
import { getLocale } from "@/lib/i18n/server";
import { translate } from "@/lib/i18n/dictionary";
import type { CreationView } from "@/lib/shared/types";

export const dynamic = "force-dynamic";

interface RemixPageProps {
  params: Promise<{ id: string }>;
}

async function loadRemixSource(id: string): Promise<CreationView | null> {
  const parsed = creationIdSchema.safeParse(id);
  if (!parsed.success) return null;
  const example = EXAMPLE_CREATIONS.find((item) => item.id === parsed.data);
  if (example) return example;
  const meta = await getStore().getCreation(parsed.data).catch(() => null);
  if (!meta) return null;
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
    likes: 0,
    liked: false,
    imageUrl: `/api/creations/${meta.id}/image`,
    reference: meta.reference ?? null,
    set: meta.set ?? null,
    source: meta.source ?? "studio",
  };
}

function remixName(name: string): string {
  const base = name.trim().slice(0, 24).trim() || "Criatura";
  return `${base} Remix`;
}

export async function generateMetadata({ params }: RemixPageProps): Promise<Metadata> {
  const { id } = await params;
  const locale = await getLocale();
  const source = await loadRemixSource(id);
  if (!source) return { title: translate(locale, "Remix no encontrado") };
  const title = translate(locale, "Remix de {name}", { name: source.name });
  const description = translate(
    locale,
    "Parte de {name} y forja tu propia versión: conserva tipo, estilo y acabado, y cambia lo que quieras antes de generar tu carta.",
    { name: source.name },
  );
  return { title, description, robots: { index: false, follow: true } };
}

export default async function RemixPage({ params }: RemixPageProps) {
  const { id } = await params;
  const source = await loadRemixSource(id);
  if (!source) notFound();
  return (
    <HomeClient
      initialPrefill={{
        values: {
          name: remixName(source.name),
          description: source.description,
          type: source.type,
          style: source.style,
          frame: source.frame,
        },
        token: 1,
        remixOf: source.name,
      }}
    />
  );
}
