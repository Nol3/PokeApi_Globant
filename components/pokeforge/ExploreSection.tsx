"use client";

import { useEffect, useState } from "react";
import { Compass, RefreshCw } from "lucide-react";
import { EXAMPLE_CREATIONS } from "@/lib/examples";
import type { CreationView } from "@/lib/shared/types";
import { CreationGrid } from "./CreationGrid";
import { useI18n } from "./I18nProvider";

interface ExploreSectionProps {
  version: number;
  onOpen: (creation: CreationView) => void;
}

export function ExploreSection({ version, onOpen }: ExploreSectionProps) {
  const { t } = useI18n();
  const [items, setItems] = useState<CreationView[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let active = true;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- fetch on mount/tab/version change
    setLoading(true);
    setError(null);
    fetch("/api/creations?scope=recent&limit=12", { cache: "no-store" })
      .then(async (response) => {
        const payload = (await response.json().catch(() => ({}))) as {
          creations?: CreationView[];
          error?: string;
        };
        if (!response.ok) throw new Error(payload.error || t("No se pudo cargar la galería."));
        return payload;
      })
      .then((payload) => {
        if (active) setItems(Array.isArray(payload.creations) ? payload.creations : []);
      })
      .catch((reason: unknown) => {
        if (active) {
          setItems([]);
          setError(t(reason instanceof Error ? reason.message : "No se pudo cargar la galería."));
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [version, retry, t]);

  const showingExamples = !loading && !error && items.length === 0;
  const shown = showingExamples ? EXAMPLE_CREATIONS : items;

  return (
    <section id="explorar" className="section-shell scroll-mt-24 border-t border-white/[0.06] py-20">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div className="max-w-2xl">
          <p className="eyebrow">
            <span className="h-1.5 w-1.5 rounded-full bg-sky-300" aria-hidden />
            {t("04 — Explorar")}
          </p>
          <h2 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
            {t("Lo que forja la comunidad")}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-400 sm:text-base">
            {t("Las últimas criaturas creadas con PokéForge. Abre cualquiera para ver su ficha completa, descargarla o guardarla en tu colección.")}
          </p>
        </div>
        <span className="chip w-fit">
          <Compass size={13} aria-hidden />
          {showingExamples ? t("Ejemplos de la casa") : t("{count} criaturas recientes", { count: items.length })}
        </span>
      </div>

      <div className="mt-8">
        {error ? (
          <div
            role="alert"
            className="flex flex-col items-center gap-3 rounded-3xl border border-rose-400/20 bg-rose-500/[0.05] px-6 py-10 text-center"
          >
            <p className="text-sm text-rose-100">{t(error)}</p>
            <button type="button" onClick={() => setRetry((value) => value + 1)} className="btn-ghost">
              <RefreshCw size={15} aria-hidden />
              {t("Reintentar")}
            </button>
          </div>
        ) : (
          <>
            {showingExamples ? (
              <p className="mb-5 text-xs leading-relaxed text-slate-500">
                {t("Aún no hay creaciones públicas: estos ejemplos muestran los cuatro acabados de carta. ¡Sé quien estrene la galería!")}
              </p>
            ) : null}
            <CreationGrid items={shown} loading={loading} onOpen={onOpen} />
          </>
        )}
      </div>
    </section>
  );
}
