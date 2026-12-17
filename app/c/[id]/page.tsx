import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SharedCreation } from "@/components/pokeforge/SharedCreation";
import { creationIdSchema } from "@/lib/validation";
import { getStore } from "@/lib/server/store";
import { getViewer } from "@/lib/server/session";
import { toCreationView } from "@/lib/server/view";
import { FRAME_META, TYPE_LABEL } from "@/lib/shared/pokemon";
import { getLocale } from "@/lib/i18n/server";
import { translate } from "@/lib/i18n/dictionary";

export const dynamic = "force-dynamic";

interface SharedPageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: SharedPageProps): Promise<Metadata> {
  const { id } = await params;
  const locale = await getLocale();
  const parsed = creationIdSchema.safeParse(id);
  if (!parsed.success) return { title: translate(locale, "Carta no encontrada") };
  try {
    const creation = await getStore().getCreation(parsed.data);
    if (!creation) return { title: translate(locale, "Carta no encontrada") };
    const title = translate(locale, "{name} · Carta {frame}", {
      name: creation.name,
      frame: translate(locale, FRAME_META[creation.frame].label),
    });
    const description = translate(
      locale,
      "{name} es una criatura de tipo {type} con {hp} PS: {description}",
      {
        name: creation.name,
        type: translate(locale, TYPE_LABEL[creation.type]),
        hp: creation.creature.hp,
        description: creation.description,
      },
    ).slice(0, 180);
    const imageUrl = `/api/creations/${creation.id}/og?lang=${locale}`;
    return {
      title,
      description,
      openGraph: {
        title,
        description,
        images: [
          {
            url: imageUrl,
            width: 1200,
            height: 630,
            alt: translate(locale, "Carta TCG de {name}, criatura de tipo {type}", {
              name: creation.name,
              type: translate(locale, TYPE_LABEL[creation.type]),
            }),
          },
        ],
      },
      twitter: {
        card: "summary_large_image",
        title,
        description,
        images: [imageUrl],
      },
    };
  } catch {
    return { title: translate(locale, "Carta") };
  }
}

export default async function SharedCardPage({ params }: SharedPageProps) {
  const { id } = await params;
  const parsed = creationIdSchema.safeParse(id);
  if (!parsed.success) notFound();

  const viewer = await getViewer();
  const creation = await getStore().getCreation(parsed.data, viewer?.id ?? null).catch(() => null);
  if (!creation) notFound();

  return <SharedCreation initial={toCreationView(creation)} />;
}
