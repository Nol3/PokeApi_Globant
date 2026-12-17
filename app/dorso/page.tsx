import type { Metadata } from "next";
import { CardBackView } from "@/components/pokeforge/CardBackView";
import { getLocale } from "@/lib/i18n/server";
import { translate } from "@/lib/i18n/dictionary";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const title = translate(locale, "Dorso oficial de carta");
  const description = translate(
    locale,
    "El dorso oficial de las cartas de PokéForge AI en PNG a 300 DPI (750 × 1050 px) listo para compartir e imprimir. El mismo que incluye el paquete de impresión.",
  );
  return {
    title,
    description,
    alternates: { canonical: "/dorso" },
    openGraph: { title, description, url: "/dorso" },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default function CardBackPage() {
  return <CardBackView />;
}
