"use client";

import Link from "next/link";
import { Compass } from "lucide-react";
import { useI18n } from "@/components/pokeforge/I18nProvider";

export default function NotFound() {
  const { t } = useI18n();
  return (
    <main className="site-bg flex min-h-screen flex-col items-center justify-center px-6 text-center">
      <span className="chip">
        <Compass size={13} aria-hidden />
        {t("Error 404")}
      </span>
      <h1 className="mt-5 font-display text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
        {t("Esta criatura se ha")} <span className="text-rainbow">{t("escapado")}</span>
      </h1>
      <p className="mt-3 max-w-md text-sm leading-relaxed text-slate-400">
        {t("No encontramos la carta que buscas: puede que el enlace esté mal escrito o que la creación ya no esté disponible.")}
      </p>
      <Link href="/" className="btn-primary mt-7">
        {t("Volver al estudio")}
      </Link>
    </main>
  );
}
