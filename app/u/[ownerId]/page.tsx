import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProfileView } from "@/components/pokeforge/ProfileView";
import { profileIdSchema } from "@/lib/validation";
import { getStore } from "@/lib/server/store";
import { getViewer } from "@/lib/server/session";
import { toCreationView } from "@/lib/server/view";
import { getLocale } from "@/lib/i18n/server";
import { translate } from "@/lib/i18n/dictionary";

export const dynamic = "force-dynamic";

interface ProfilePageProps {
  params: Promise<{ ownerId: string }>;
}

function parseOwnerId(value: string): string | null {
  const parsed = profileIdSchema.safeParse(value);
  if (!parsed.success || parsed.data.startsWith("guest:")) return null;
  return parsed.data;
}

export async function generateMetadata({ params }: ProfilePageProps): Promise<Metadata> {
  const { ownerId } = await params;
  const locale = await getLocale();
  const id = parseOwnerId(ownerId);
  if (!id) return { title: translate(locale, "Perfil no encontrado") };
  try {
    const list = await getStore().listByOwner(id, { limit: 24 });
    if (!list.length) return { title: translate(locale, "Perfil no encontrado") };
    const name = list.find((item) => item.ownerName)?.ownerName ?? translate(locale, "Creador de PokéForge");
    const title = translate(locale, "Perfil de {name}", { name });
    const description = translate(
      locale,
      list.length === 1
        ? "{name} ha forjado {count} criatura original en PokéForge AI. Descubre su galería pública de cartas TCG."
        : "{name} ha forjado {count} criaturas originales en PokéForge AI. Descubre su galería pública de cartas TCG.",
      { name, count: list.length },
    );
    const imageUrl = `/api/creations/${list[0].id}/og?lang=${locale}`;
    return {
      title,
      description,
      alternates: { canonical: `/u/${id}` },
      openGraph: {
        title,
        description,
        type: "profile",
        images: [{ url: imageUrl, width: 1200, height: 630, alt: title }],
      },
      twitter: { card: "summary_large_image", title, description, images: [imageUrl] },
    };
  } catch {
    return { title: translate(locale, "Perfil no encontrado") };
  }
}

export default async function ProfilePage({ params }: ProfilePageProps) {
  const { ownerId } = await params;
  const id = parseOwnerId(ownerId);
  if (!id) notFound();
  const viewer = await getViewer();
  const list = await getStore()
    .listByOwner(id, { viewerId: viewer?.id ?? null, limit: 24 })
    .catch(() => []);
  if (!list.length) notFound();
  const name = list.find((item) => item.ownerName)?.ownerName ?? "PokéForge";

  return (
    <ProfileView
      ownerId={id}
      name={name}
      isOwner={viewer?.id === id}
      creations={list.map((item) => toCreationView(item))}
    />
  );
}
