"use client";

import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { Shuffle, Sparkles, X } from "lucide-react";
import { FRAME_META, STYLE_META, TYPE_LABEL, TYPE_THEMES } from "@/lib/shared/pokemon";
import type { CreationView } from "@/lib/shared/types";
import { CreationActions } from "./CreationActions";
import { useI18n } from "./I18nProvider";
import { TcgCard } from "./TcgCard";
import { TypeIcon, TypePill } from "./icons";

interface CardModalProps {
  creation: CreationView;
  onClose: () => void;
  onUpdate: (patch: Partial<CreationView>) => void;
  onMutated?: () => void;
  onUseExample?: (creation: CreationView) => void;
  onEdit?: (creation: CreationView) => void;
}

export function CardModal({
  creation,
  onClose,
  onUpdate,
  onMutated,
  onUseExample,
  onEdit,
}: CardModalProps) {
  const { t } = useI18n();
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    closeRef.current?.focus();
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [onClose]);

  const creature = creation.creature;
  const theme = TYPE_THEMES[creation.type];
  const style = STYLE_META[creation.style];
  const frame = FRAME_META[creation.frame];

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={t("{name} — detalle de la carta", { name: creation.name })}
      data-testid="card-modal"
    >
      <button
        type="button"
        aria-label={t("Cerrar detalle")}
        onClick={onClose}
        className="absolute inset-0 cursor-default bg-[#03060f]/85 backdrop-blur-md"
      />
      <div className="animate-fade-up glass relative z-10 max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-3xl p-5 shadow-2xl shadow-black/60 sm:p-7">
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          aria-label={t("Cerrar")}
          className="absolute right-4 top-4 z-10 rounded-xl border border-white/10 bg-white/5 p-2 text-slate-300 transition hover:bg-white/10 hover:text-white"
        >
          <X size={18} aria-hidden />
        </button>

        <div className="grid items-start gap-7 md:grid-cols-[minmax(0,330px)_minmax(0,1fr)]">
          <div
            className="mx-auto w-full max-w-[330px] rounded-2xl p-1"
            style={{
              background: `radial-gradient(70% 55% at 50% 30%, color-mix(in srgb, ${theme.base} 28%, transparent), transparent 72%)`,
            }}
          >
            <TcgCard creation={creation} interactive />
          </div>

          <div className="min-w-0 pt-2 md:pt-6">
            <div className="flex flex-wrap items-center gap-2">
              <TypePill type={creation.type} />
              <span className="chip">{t(style.label)}</span>
              <span className="chip">{t(frame.label)}</span>
              {creation.set ? (
                <span className="chip" data-testid="set-chip">
                  {t("Set {name} · {index}/{size}", {
                    name: creation.set.name,
                    index: String(creation.set.index + 1).padStart(3, "0"),
                    size: String(creation.set.size).padStart(3, "0"),
                  })}
                </span>
              ) : null}
              {creation.source === "pack" ? (
                <span className="chip border-sky-300/30 text-sky-100" data-testid="pack-chip">
                  {t("Sobre diario")}
                </span>
              ) : null}
              {creation.reference ? (
                <span
                  className="chip border-emerald-300/30 text-emerald-100"
                  data-testid="reference-chip"
                  title={t("Paleta extraída de la foto: {palette}", {
                    palette: creation.reference.palette.join(", ") || t("sin colores"),
                  })}
                >
                  {t("Foto de referencia")}
                </span>
              ) : null}
              {creation.isExample ? (
                <span className="chip border-amber-300/30 text-amber-200">{t("Ejemplo")}</span>
              ) : null}
            </div>

            <h2 className="mt-4 font-display text-3xl font-extrabold tracking-tight text-white">
              {creation.name}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">{creation.description}</p>

            <dl className="mt-5 grid grid-cols-2 gap-2 text-xs sm:grid-cols-3">
              {[
                [t("PS"), String(creature.hp)],
                [t("Categoría"), creature.category],
                [t("Altura"), `${creature.heightM.toFixed(1)} m`],
                [t("Peso"), `${creature.weightKg.toFixed(1)} kg`],
                [t("Nº Pokédex"), `#${String(creature.dexNumber).padStart(3, "0")}`],
                [t("Rareza"), creature.rarity.label],
              ].map(([label, value]) => (
                <div key={label} className="rounded-xl border border-white/[0.06] bg-white/[0.025] px-3 py-2">
                  <dt className="text-[10px] uppercase tracking-[0.14em] text-slate-500">{label}</dt>
                  <dd className="mt-0.5 truncate text-[13px] font-semibold text-slate-100">{value}</dd>
                </div>
              ))}
            </dl>

            <div className="mt-5 space-y-2.5 rounded-2xl border border-white/[0.06] bg-white/[0.02] p-4 text-sm">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.16em]" style={{ color: theme.light }}>
                  {t("Habilidad · {name}", { name: creature.ability.name })}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-slate-300">{creature.ability.description}</p>
              </div>
              {creature.moves.map((move) => (
                <div key={move.name} className="border-t border-white/[0.06] pt-2.5">
                  <p className="flex items-center justify-between gap-2 text-[13px] font-semibold text-white">
                    <span className="flex items-center gap-1.5">
                      <span
                        role="img"
                        className="inline-flex items-center gap-0.5"
                        aria-label={t("Coste: {cost} energía", { cost: move.cost })}
                      >
                        {Array.from({ length: move.cost }).map((_, index) => (
                          <span
                            key={index}
                            className="flex h-4 w-4 items-center justify-center rounded-full border border-white/30"
                            style={{
                              background: `radial-gradient(circle at 35% 30%, ${theme.light}, ${theme.base} 60%, ${theme.deep})`,
                            }}
                            aria-hidden
                          >
                            <TypeIcon type={creation.type} width={9} height={9} className="text-white/95" />
                          </span>
                        ))}
                      </span>
                      {move.name}
                    </span>
                    <span className="font-display text-base">{move.damage}</span>
                  </p>
                  <p className="mt-0.5 text-xs leading-relaxed text-slate-400">{move.description}</p>
                </div>
              ))}
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-white/[0.06] pt-2.5 text-[11px] text-slate-400">
                <span>
                  {t("Debilidad:")}{" "}
                  <span className="font-semibold text-slate-200">
                    {t(TYPE_LABEL[creature.weakness.type])} {creature.weakness.multiplier}
                  </span>
                </span>
                <span>
                  {t("Retirada:")} <span className="font-semibold text-slate-200">{creature.retreat}</span>
                </span>
                <span>
                  {t("Altura {height} m · Peso {weight} kg", {
                    height: creature.heightM.toFixed(1),
                    weight: creature.weightKg.toFixed(1),
                  })}
                </span>
              </div>
            </div>

            <div className="mt-5 space-y-3">
              {creation.isExample ? (
                <>
                  <p className="text-xs leading-relaxed text-slate-400">
                    {t("Carta de ejemplo con ilustración de muestra. Puedes descargarla o usarla como punto de partida para tu propia criatura.")}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {onUseExample ? (
                      <button
                        type="button"
                        onClick={() => onUseExample(creation)}
                        className="btn-primary"
                      >
                        <Sparkles size={16} aria-hidden />
                        {t("Forjar una criatura así")}
                      </button>
                    ) : null}
                    <Link href={`/remix/${creation.id}`} className="btn-ghost" data-testid="remix-button">
                      <Shuffle size={15} aria-hidden />
                      {t("Remixar")}
                    </Link>
                  </div>
                  <CreationActions
                    creation={creation}
                    onUpdate={onUpdate}
                    onMutated={onMutated}
                    onEdit={onEdit}
                  />
                </>
              ) : (
                <>
                  <CreationActions
                    creation={creation}
                    onUpdate={onUpdate}
                    onMutated={onMutated}
                    onEdit={onEdit}
                  />
                  <div className="flex flex-wrap items-center gap-2">
                    <Link href={`/remix/${creation.id}`} className="btn-ghost px-3.5" data-testid="remix-button">
                      <Shuffle size={15} aria-hidden />
                      {t("Remixar")}
                    </Link>
                  </div>
                  <p className="text-[11px] text-slate-400">
                    {creation.provider === "demo"
                      ? t("Modo demo · ilustración vectorial procedural (sin API key de IA).")
                      : t("Ilustración generada con {brand} ({model}) en {seconds} s.", {
                          brand: creation.provider === "flux2" ? "FLUX.2" : "Nano Banana",
                          model: creation.model,
                          seconds: (creation.latencyMs / 1000).toFixed(1),
                        })}
                  </p>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
