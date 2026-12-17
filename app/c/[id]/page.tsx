import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SharedCreation } from "@/components/pokeforge/SharedCreation";
import { creationIdSchema } from "@/lib/validation";
import { getStore } from "@/lib/server/store";
import { getViewer } from "@/lib/server/session";
import { toCreationView } from "@/lib/server/view";
import { FRAME_META, TYPE_LABEL } from "@/lib/shared/pokemon";

export const dynamic = "force-dynamic";

interface SharedPageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: SharedPageProps): Promise<Metadata> {
  const { id } = await params;
  const parsed = creationIdSchema.safeParse(id);
  if (!parsed.success) return { title: "Carta no encontrada" };
  try {
    const creation = await getStore().getCreation(parsed.data);
    if (!creation) return { title: "Carta no encontrada" };
    const title = `${creation.name} · Carta ${FRAME_META[creation.frame].label}`;
    const description =
      `${creation.name} es una criatura de tipo ${TYPE_LABEL[creation.type]} con ${creation.creature.hp} PS: ${creation.description}`.slice(
        0,
        180,
      );
    const imageUrl = `/api/creations/${creation.id}/og`;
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
            alt: `Carta TCG de ${creation.name}, criatura de tipo ${TYPE_LABEL[creation.type]}`,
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
    return { title: "Carta" };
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
