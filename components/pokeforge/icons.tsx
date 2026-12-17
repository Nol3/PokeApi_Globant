"use client";

import type { SVGProps } from "react";
import {
  Bug,
  Circle,
  Droplets,
  Eye,
  Flame,
  Gem,
  Ghost,
  Heart,
  Leaf,
  Moon,
  Mountain,
  Shield,
  Skull,
  Snowflake,
  Sparkles,
  Swords,
  Wind,
  Zap,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { TYPE_THEMES, type PokemonType, type TypeIconKey } from "@/lib/shared/pokemon";

const ICONS: Record<TypeIconKey, typeof Flame> = {
  circle: Circle,
  flame: Flame,
  droplets: Droplets,
  zap: Zap,
  leaf: Leaf,
  snowflake: Snowflake,
  swords: Swords,
  skull: Skull,
  mountain: Mountain,
  wind: Wind,
  eye: Eye,
  bug: Bug,
  gem: Gem,
  ghost: Ghost,
  sparkles: Sparkles,
  moon: Moon,
  shield: Shield,
  heart: Heart,
};

export function TypeIcon({
  type,
  ...props
}: { type: PokemonType } & Omit<SVGProps<SVGSVGElement>, "type">) {
  const Icon = ICONS[TYPE_THEMES[type].icon];
  return <Icon aria-hidden {...props} />;
}

export function TypePill({ type, className }: { type: PokemonType; className?: string }) {
  const theme = TYPE_THEMES[type];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold",
        className,
      )}
      style={{
        borderColor: `color-mix(in srgb, ${theme.base} 45%, transparent)`,
        backgroundColor: `color-mix(in srgb, ${theme.base} 16%, transparent)`,
        color: theme.light,
      }}
    >
      <TypeIcon type={type} width={12} height={12} />
      {theme.label}
    </span>
  );
}

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden focusable="false">
      <defs>
        <linearGradient id="pf-logo-gradient" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fde68a" />
          <stop offset="0.5" stopColor="#fb7185" />
          <stop offset="1" stopColor="#a78bfa" />
        </linearGradient>
      </defs>
      <rect x="4" y="4" width="56" height="56" rx="18" fill="#0b1120" stroke="url(#pf-logo-gradient)" strokeWidth="3" />
      <circle cx="32" cy="32" r="17" fill="none" stroke="url(#pf-logo-gradient)" strokeWidth="2.6" opacity="0.8" />
      <path
        d="M32 15 L36.5 27.5 L49 32 L36.5 36.5 L32 49 L27.5 36.5 L15 32 L27.5 27.5 Z"
        fill="url(#pf-logo-gradient)"
      />
    </svg>
  );
}

export function GithubIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden {...props}>
      <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56 0-.28-.01-1.02-.02-2-3.2.7-3.88-1.54-3.88-1.54-.52-1.33-1.28-1.68-1.28-1.68-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.55-.29-5.23-1.28-5.23-5.68 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.18 1.18a11.1 11.1 0 0 1 2.9-.39c.98 0 1.97.13 2.9.39 2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.83 1.19 3.09 0 4.41-2.69 5.38-5.25 5.67.41.36.78 1.06.78 2.14 0 1.54-.01 2.79-.01 3.17 0 .31.21.68.8.56A10.51 10.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
    </svg>
  );
}
