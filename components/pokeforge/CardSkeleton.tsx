"use client";

import type { CSSProperties } from "react";
import { Loader2, Sparkles } from "lucide-react";
import { FRAME_META, TYPE_THEMES, type CardFrame, type PokemonType } from "@/lib/shared/pokemon";
import { useI18n } from "./I18nProvider";

const STEPS = [
  "Invocando energía elemental…",
  "Trazando la silueta de tu criatura…",
  "Pintando luz, texturas y atmósfera…",
  "Aplicando la lámina holográfica…",
];

interface CardSkeletonProps {
  type: PokemonType;
  frame: CardFrame;
  stepIndex?: number;
}

/** Esqueleto temático de carta TCG mientras se genera la ilustración. */
export function CardSkeleton({ type, frame, stepIndex = 0 }: CardSkeletonProps) {
  const { t } = useI18n();
  const theme = TYPE_THEMES[type];
  const frameMeta = FRAME_META[frame];
  const step = STEPS[stepIndex % STEPS.length];

  return (
    <div
      className="tcg-scene"
      style={
        {
          "--type-base": theme.base,
          "--type-light": theme.light,
          "--type-deep": theme.deep,
        } as CSSProperties
      }
    >
      <div className="tcg-card" data-frame={frame} aria-hidden>
        <div className="tcg-frame-bg" />
        <div className="tcg-surface" />
        <div className="tcg-art">
          <div className="flex h-full w-full items-center justify-center bg-[#080d1b]">
            <div className="text-center">
              <div
                className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-white/10"
                style={{ background: `radial-gradient(circle at 35% 30%, ${theme.light}, ${theme.base} 55%, ${theme.deep})` }}
              >
                <Sparkles className="h-7 w-7 animate-pulse text-white/90" />
              </div>
            </div>
          </div>
          <div className="animate-shimmer absolute inset-0 bg-[linear-gradient(110deg,transparent_20%,rgba(255,255,255,0.28)_45%,transparent_70%)]" />
        </div>
        <div className="tcg-info">
          <div className="tcg-rarity">
            <span className="tcg-category">{t("Forjando criatura")}</span>
            <span className="tcg-rarity-tag">{t(frameMeta.rarityLabel)}</span>
          </div>
          <div className="h-[3.4cqw] w-[62%] animate-pulse rounded-full bg-white/15" />
          <div className="mt-[1.4cqw] h-[2.6cqw] w-[88%] animate-pulse rounded-full bg-white/10" />
          <div className="mt-[1.2cqw] h-[2.6cqw] w-[70%] animate-pulse rounded-full bg-white/10" />
          <div className="mt-[2.4cqw] flex items-center gap-[1.2cqw]">
            <span className="tcg-orb tcg-orb--cost" />
            <span className="h-[3cqw] w-[46%] animate-pulse rounded-full bg-white/15" />
            <span className="ml-auto h-[3cqw] w-[12%] animate-pulse rounded-full bg-white/15" />
          </div>
          <div className="mt-[2.2cqw] flex items-center gap-[1.2cqw]">
            <span className="tcg-orb tcg-orb--cost" />
            <span className="tcg-orb tcg-orb--cost" />
            <span className="h-[3cqw] w-[40%] animate-pulse rounded-full bg-white/15" />
            <span className="ml-auto h-[3cqw] w-[12%] animate-pulse rounded-full bg-white/15" />
          </div>
          <div className="tcg-colophon mt-[2.4cqw]">
            <span>PFX ???/198</span>
            <span>Illus. PokéForge AI</span>
          </div>
        </div>
        <div className="tcg-foil" />
      </div>
      <div className="mt-5 flex items-center justify-center gap-2 text-sm text-slate-300" role="status" aria-live="polite">
        <Loader2 size={16} className="animate-spin text-fuchsia-300" aria-hidden />
        <span>{t(step)}</span>
      </div>
    </div>
  );
}

export { STEPS as SKELETON_STEPS };
