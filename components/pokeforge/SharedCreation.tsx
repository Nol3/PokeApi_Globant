"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Sparkles } from "lucide-react";
import { CardEditorModal } from "./CardEditorModal";
import { useI18n } from "./I18nProvider";
import { CreationActions } from "./CreationActions";
import { SiteFooter } from "./SiteFooter";
import { SiteHeader } from "./SiteHeader";
import { TcgCard } from "./TcgCard";
import { TypePill } from "./icons";
import { FRAME_META, STYLE_META, TYPE_THEMES } from "@/lib/shared/pokemon";
import type { CreationView } from "@/lib/shared/types";

export function SharedCreation({ initial }: { initial: CreationView }) {
  const { t } = useI18n();
  const [creation, setCreation] = useState(initial);
  const [editing, setEditing] = useState(false);
  const theme = TYPE_THEMES[creation.type];
  const frame = FRAME_META[creation.frame];

  const applyUpdate = (patch: Partial<CreationView>) => {
    setCreation((current) => ({ ...current, ...patch }));
  };

  return (
    <div className="site-bg min-h-screen">
      <SiteHeader />
      <main className="section-shell py-10 sm:py-14">
        <Link
          href="/#estudio"
          className="inline-flex items-center gap-2 text-sm text-slate-300 transition hover:text-white"
        >
          <ArrowLeft size={15} aria-hidden />
          {t("Volver al estudio")}
        </Link>

        <div className="mt-6 grid items-start gap-10 lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)]">
          <div
            className="mx-auto w-full max-w-[400px] rounded-3xl p-2"
            style={{
              background: `radial-gradient(70% 55% at 50% 30%, color-mix(in srgb, ${theme.base} 26%, transparent), transparent 72%)`,
            }}
          >
            <TcgCard creation={creation} interactive />
          </div>

          <div className="min-w-0">
            <p className="eyebrow">
              <Sparkles size={13} aria-hidden />
              {t("Carta compartida")}
            </p>
            <h1 className="mt-3 font-display text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
              {creation.name}
            </h1>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <TypePill type={creation.type} />
              <span className="chip">{t(STYLE_META[creation.style].label)}</span>
              <span className="chip">{t(frame.label)}</span>
              <span className="chip">{creation.creature.rarity.label}</span>
              {creation.set ? (
                <span className="chip">
                  {t("Set {name} · {index}/{size}", {
                    name: creation.set.name,
                    index: String(creation.set.index + 1).padStart(3, "0"),
                    size: String(creation.set.size).padStart(3, "0"),
                  })}
                </span>
              ) : null}
              {creation.reference ? (
                <span className="chip border-emerald-300/30 text-emerald-100">{t("Foto de referencia")}</span>
              ) : null}
              {creation.source === "pack" ? (
                <span className="chip border-sky-300/30 text-sky-100" data-testid="pack-chip">{t("Sobre diario")}</span>
              ) : null}
            </div>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-slate-300">
              {creation.description}
            </p>

            <div className="mt-7 space-y-4">
              <CreationActions
                creation={creation}
                onUpdate={applyUpdate}
                onEdit={() => setEditing(true)}
              />
              <p className="text-[11px] leading-relaxed text-slate-500">
                {creation.provider === "demo"
                  ? t("Modo demo · ilustración vectorial procedural (sin API key de IA).")
                  : t("Ilustración generada con {brand} ({model}) en {seconds} s.", {
                      brand: creation.provider === "flux2" ? "FLUX.2" : "Nano Banana",
                      model: creation.model,
                      seconds: (creation.latencyMs / 1000).toFixed(1),
                    })}
              </p>
              {creation.liked ? (
                <p className="text-xs text-rose-200">
                  {t("Guardada en tu colección: la encontrarás en la sección «Colección» de la portada.")}
                </p>
              ) : null}
            </div>

            <div className="glass mt-8 rounded-3xl p-5 sm:p-6">
              <h2 className="font-display text-xl font-bold text-white">
                {t("¿Te gusta esta criatura? Forja la tuya")}
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-400">
                {t("Describe una idea imposible, elige tipo y acabado, y consigue tu propia carta TCG con holo interactivo en segundos.")}
              </p>
              <Link href="/#estudio" className="btn-primary mt-4">
                <Sparkles size={16} aria-hidden />
                {t("Crear mi criatura")}
              </Link>
            </div>
          </div>
        </div>
      </main>
      <SiteFooter />
      {editing ? (
        <CardEditorModal
          creation={creation}
          onClose={() => setEditing(false)}
          onSaved={(updated) => {
            setCreation(updated);
            setEditing(false);
          }}
        />
      ) : null}
    </div>
  );
}
