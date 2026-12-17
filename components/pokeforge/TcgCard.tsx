"use client";

import { useRef, type CSSProperties, type PointerEvent } from "react";
import { Star } from "lucide-react";
import { cardChrome } from "@/lib/card-chrome";
import { cn } from "@/lib/utils";
import { TYPE_THEMES, type PokemonType } from "@/lib/shared/pokemon";
import type { CreationView } from "@/lib/shared/types";
import { useI18n } from "./I18nProvider";
import { TypeIcon } from "./icons";

export function EnergyOrb({
  type,
  size = "md",
  className,
}: {
  type: PokemonType;
  size?: "hp" | "cost" | "sm" | "md";
  className?: string;
}) {
  const theme = TYPE_THEMES[type];
  const sizeClass = size === "md" ? "" : `tcg-orb--${size}`;
  return (
    <span
      className={cn("tcg-orb", sizeClass, className)}
      style={
        {
          "--orb": theme.base,
          "--orb-light": theme.light,
          "--orb-deep": theme.deep,
        } as CSSProperties
      }
      aria-hidden
    >
      <TypeIcon type={type} />
    </span>
  );
}

interface TcgCardProps {
  creation: CreationView;
  interactive?: boolean;
  /** Oculta la carta a lectores de pantalla cuando el contenedor ya describe la carta. */
  decorative?: boolean;
  /** Marca la ilustración como candidata LCP (eager + fetchPriority high). */
  priority?: boolean;
  /** `sizes` para las variantes responsive de las ilustraciones de ejemplo. */
  imageSizes?: string;
  className?: string;
  imageClassName?: string;
}

const SHOWCASE_IMAGE = /^\/showcase\/([a-z0-9-]+)\.jpg$/i;

/**
 * Carta coleccionable estilo Pokémon TCG moderno.
 * - Se adapta al ancho del contenedor con container query units (cqw).
 * - interactive: tilt 3D + brillo holo que sigue al puntero (desactivado en touch/reduced-motion).
 */
export function TcgCard({
  creation,
  interactive = true,
  decorative = false,
  priority = false,
  imageSizes,
  className,
  imageClassName,
}: TcgCardProps) {
  const { locale, t } = useI18n();
  const chrome = cardChrome(locale);
  const sceneRef = useRef<HTMLDivElement>(null);
  const theme = TYPE_THEMES[creation.type];
  const creature = creation.creature;
  const imageSrc = creation.imageDataUrl ?? creation.imageUrl;
  const showcaseMatch = SHOWCASE_IMAGE.exec(imageSrc);
  const showcaseSrcSet = showcaseMatch
    ? `/showcase/${showcaseMatch[1]}-384.webp 384w, /showcase/${showcaseMatch[1]}-768.webp 768w`
    : undefined;

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!interactive || event.pointerType === "touch") return;
    const el = sceneRef.current;
    if (!el) return;
    if (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }
    const rect = el.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    const px = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
    const py = Math.min(1, Math.max(0, (event.clientY - rect.top) / rect.height));
    el.dataset.tilting = "true";
    el.style.setProperty("--px", (px * 100).toFixed(1));
    el.style.setProperty("--py", (py * 100).toFixed(1));
    el.style.setProperty("--rx", `${((px - 0.5) * 15).toFixed(2)}deg`);
    el.style.setProperty("--ry", `${((0.5 - py) * 13).toFixed(2)}deg`);
  };

  const resetTilt = () => {
    const el = sceneRef.current;
    if (!el) return;
    delete el.dataset.tilting;
    el.style.setProperty("--px", "50");
    el.style.setProperty("--py", "50");
    el.style.setProperty("--rx", "0deg");
    el.style.setProperty("--ry", "0deg");
  };

  const sceneStyle = {
    "--type-base": theme.base,
    "--type-light": theme.light,
    "--type-deep": theme.deep,
  } as CSSProperties;

  return (
    <div
      ref={sceneRef}
      className={cn("tcg-scene", className)}
      data-frame={creation.frame}
      data-type={creation.type}
      style={sceneStyle}
      onPointerMove={handlePointerMove}
      onPointerLeave={resetTilt}
      onPointerCancel={resetTilt}
      {...(decorative ? { "aria-hidden": true as const } : {})}
    >
      <div className="tcg-card" data-frame={creation.frame} data-style={creation.style}>
        <div className="tcg-frame-bg" aria-hidden />
        <div className="tcg-surface" aria-hidden />

        <div className="tcg-art">
          <img
            src={imageSrc}
            srcSet={showcaseSrcSet}
            sizes={showcaseSrcSet ? (imageSizes ?? "(min-width: 1024px) 460px, (min-width: 640px) 60vw, 85vw") : undefined}
            alt={decorative ? "" : chrome.illustrationAlt(creation.name, t(theme.label))}
            loading={priority ? "eager" : "lazy"}
            fetchPriority={priority ? "high" : "auto"}
            draggable={false}
            decoding="async"
            className={imageClassName}
          />
        </div>

        <div className="tcg-header">
          <h3 className="tcg-name">{creation.name}</h3>
          <div className="tcg-hp">
            <span className="tcg-hp-label">{chrome.hp}</span>
            <span className="tcg-hp-value">{creature.hp}</span>
            <EnergyOrb type={creation.type} size="hp" />
          </div>
        </div>

        <div className="tcg-info">
          <div className="tcg-rarity">
            <span className="tcg-category">{creature.category}</span>
            <span className="tcg-rarity-tag">
              <span className="tcg-stars" aria-hidden>
                {Array.from({ length: creature.rarity.stars }).map((_, index) => (
                  <Star key={index} fill="currentColor" strokeWidth={0} />
                ))}
              </span>
              {t(creature.rarity.label)}
            </span>
          </div>

          <div className="tcg-ability">
            <div>
              <span className="tcg-tag">{chrome.ability}</span>
              <span className="tcg-ability-name">{creature.ability.name}</span>
            </div>
            <p className="tcg-ability-desc">{creature.ability.description}</p>
          </div>

          <div className="tcg-attacks">
            {creature.moves.map((move) => (
              <div className="tcg-move" key={move.name}>
                <div className="tcg-move-head">
                  <span className="tcg-move-cost">
                    {Array.from({ length: move.cost }).map((_, index) => (
                      <EnergyOrb key={index} type={creation.type} size="cost" />
                    ))}
                  </span>
                  <span className="tcg-move-name">{move.name}</span>
                  <span className="tcg-move-damage">{move.damage}</span>
                </div>
                <p className="tcg-move-desc">{move.description}</p>
              </div>
            ))}
          </div>

          <div className="tcg-divider" aria-hidden />

          <div className="tcg-stats">
            <span className="tcg-stat">
              {chrome.weakness}
              <EnergyOrb type={creature.weakness.type} size="sm" />
              <strong>{creature.weakness.multiplier}</strong>
            </span>
            <span className="tcg-stat">
              {chrome.retreat}
              <span className="tcg-move-cost">
                {Array.from({ length: creature.retreat }).map((_, index) => (
                  <EnergyOrb key={index} type="normal" size="sm" />
                ))}
              </span>
            </span>
          </div>

          <p className="tcg-flavor">{creature.flavor}</p>
          <div className="tcg-colophon">
            <span>{creature.setCode}</span>
            <span>{chrome.illustrator}</span>
          </div>
        </div>

        <div className="tcg-foil" aria-hidden />
        <div className="tcg-glare" aria-hidden />
      </div>
    </div>
  );
}
