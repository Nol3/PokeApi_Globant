import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SetView } from "@/components/pokeforge/SetView";
import { creationIdSchema } from "@/lib/validation";
import { getStore } from "@/lib/server/store";
import { getViewer } from "@/lib/server/session";
import { toCreationView } from "@/lib/server/view";
import { getLocale } from "@/lib/i18n/server";
import { translate } from "@/lib/i18n/dictionary";

export const dynamic = "force-dynamic";

interface SetPageProps {
  params: Promise<{ setId: string }>;
}

export async function generateMetadata({ params }: SetPageProps): Promise<Metadata> {
  const { setId } = await params;
  const locale = await getLocale();
  const parsed = creationIdSchema.safeParse(setId);
  if (!parsed.success) return { title: translate(locale, "Set no encontrado") };
  try {
    const list = await getStore().listBySet(parsed.data, { limit: 12 });
    const meta = list[0]?.set;
    if (!list.length || !meta) return { title: translate(locale, "Set no encontrado") };
    const title = translate(locale, "Set «{name}» · {count} cartas", {
      name: meta.name,
      count: list.length,
    });
    const description = translate(
      locale,
      "Un set de {count} criaturas originales forjadas con PokéForge AI: {names}.",
      { count: list.length, names: list.map((item) => item.name).join(", ") },
    ).slice(0, 180);
    const imageUrl = `/api/creations/${list[0].id}/og?lang=${locale}`;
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
            alt: translate(locale, "Set «{name}» de PokéForge AI", { name: meta.name }),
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
    return { title: translate(locale, "Set") };
  }
}

export default async function SetPage({ params }: SetPageProps) {
  const { setId } = await params;
  const parsed = creationIdSchema.safeParse(setId);
  if (!parsed.success) notFound();

  const viewer = await getViewer();
  const list = await getStore()
    .listBySet(parsed.data, { viewerId: viewer?.id ?? null, limit: 12 })
    .catch(() => []);
  const meta = list[0]?.set;
  if (!list.length || !meta) notFound();

  return (
    <SetView
      setId={parsed.data}
      setName={meta.name}
      creations={list.map((item) => toCreationView(item))}
    />
  );
}
