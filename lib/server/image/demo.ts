import { createRng } from "../../creature";
import { stableSeed } from "../../prompt";
import { TYPE_THEMES, type CardFrame, type CreatureStyle, type PokemonType } from "../../shared/pokemon";
import type { ImageProvider, ImageRequest, ImageResult } from "./types";

/**
 * Proveedor de demostración: ilustración vectorial procedural (SVG) generada
 * en el servidor sin API keys. Permite que la app, los tests y el despliegue
 * funcionen de extremo a extremo antes de configurar FLUX.2 / Nano Banana.
 * No pretende sustituir a un modelo de difusión: la UI lo etiqueta como demo.
 */

function esc(value: string): string {
  return value.replace(/[^a-zA-Z0-9#(),.%\s-]/g, "");
}

interface Palette {
  base: string;
  light: string;
  deep: string;
  accent: string;
}

function stars(rng: () => number, count: number, palette: Palette): string {
  let out = "";
  for (let i = 0; i < count; i += 1) {
    const x = 40 + rng() * 944;
    const y = 40 + rng() * 720;
    const r = 2 + rng() * 7;
    const o = 0.18 + rng() * 0.5;
    out += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(1)}" fill="${i % 3 === 0 ? palette.light : "#ffffff"}" opacity="${o.toFixed(2)}"/>`;
  }
  return out;
}

function ears(rng: () => number, variant: number, palette: Palette, stroke: string): string {
  if (variant === 1) {
    return `
      <circle cx="-104" cy="-270" r="56" fill="url(#bodyGrad)" stroke="${stroke}" stroke-width="10"/>
      <circle cx="104" cy="-270" r="56" fill="url(#bodyGrad)" stroke="${stroke}" stroke-width="10"/>
      <circle cx="-104" cy="-270" r="26" fill="${palette.light}" opacity="0.7"/>
      <circle cx="104" cy="-270" r="26" fill="${palette.light}" opacity="0.7"/>`;
  }
  if (variant === 2) {
    return `
      <path d="M -78 -300 C -110 -370 -150 -392 -164 -372 C -146 -340 -128 -304 -104 -272 Z" fill="${palette.accent}" stroke="${stroke}" stroke-width="10" stroke-linejoin="round"/>
      <path d="M 78 -300 C 110 -370 150 -392 164 -372 C 146 -340 128 -304 104 -272 Z" fill="${palette.accent}" stroke="${stroke}" stroke-width="10" stroke-linejoin="round"/>
      <path d="M -120 -350 C -138 -320 -128 -288 -112 -276" fill="none" stroke="${palette.light}" stroke-width="7" opacity="0.7" stroke-linecap="round"/>
      <path d="M 120 -350 C 138 -320 128 -288 112 -276" fill="none" stroke="${palette.light}" stroke-width="7" opacity="0.7" stroke-linecap="round"/>`;
  }
  return `
    <path d="M -120 -232 L -152 -366 Q -146 -382 -128 -374 L -44 -300 Z" fill="url(#bodyGrad)" stroke="${stroke}" stroke-width="10" stroke-linejoin="round"/>
    <path d="M 120 -232 L 152 -366 Q 146 -382 128 -374 L 44 -300 Z" fill="url(#bodyGrad)" stroke="${stroke}" stroke-width="10" stroke-linejoin="round"/>
    <path d="M -128 -270 L -140 -340 L -78 -296 Z" fill="${palette.light}" opacity="0.65"/>
    <path d="M 128 -270 L 140 -340 L 78 -296 Z" fill="${palette.light}" opacity="0.65"/>`;
}

function tail(rng: () => number, type: PokemonType, palette: Palette, stroke: string): string {
  const dir = rng() > 0.5 ? 1 : -1;
  const theme = TYPE_THEMES[type];
  const tipByIcon: Record<string, string> = {
    flame: `<path d="M 0 0 C 26 -34 18 -72 -6 -98 C -34 -70 -40 -28 -8 6 Z" fill="${palette.accent}" stroke="${stroke}" stroke-width="9"/>`,
    droplets: `<path d="M 0 -92 C 34 -52 46 -18 0 8 C -46 -18 -34 -52 0 -92 Z" fill="${palette.light}" stroke="${stroke}" stroke-width="9"/>`,
    zap: `<path d="M 16 -96 L -34 -34 L -4 -34 L -22 8 L 40 -48 L 8 -48 Z" fill="${palette.light}" stroke="${stroke}" stroke-width="8" stroke-linejoin="round"/>`,
    leaf: `<path d="M 0 -98 C 46 -72 48 -22 0 6 C -48 -22 -46 -72 0 -98 Z" fill="${palette.light}" stroke="${stroke}" stroke-width="9"/><path d="M 0 -84 L 0 -8" stroke="${stroke}" stroke-width="6" opacity="0.6"/>`,
    snowflake: `<path d="M 0 -92 L 26 -50 L 0 6 L -26 -50 Z" fill="${palette.light}" stroke="${stroke}" stroke-width="9" stroke-linejoin="round"/><path d="M 0 -78 L 0 -12 M -16 -52 L 16 -52" stroke="#ffffff" stroke-width="6" opacity="0.8"/>`,
    sparkles: `<path d="M 0 -104 L 24 -48 L 76 -24 L 24 0 L 0 40 L -24 0 L -76 -24 L -24 -48 Z" fill="url(#bodyGrad)" stroke="${stroke}" stroke-width="9" stroke-linejoin="round"/>`,
    moon: `<path d="M 26 -92 C -30 -88 -52 -34 -18 6 C 8 -8 34 -24 46 -58 C 26 -50 4 -54 -4 -70 C 8 -80 18 -88 26 -92 Z" fill="${palette.light}" stroke="${stroke}" stroke-width="9"/>`,
    heart: `<path d="M 0 -40 C -30 -72 -74 -48 -58 -12 C -46 14 -12 30 0 44 C 12 30 46 14 58 -12 C 74 -48 30 -72 0 -40 Z" fill="${palette.light}" stroke="${stroke}" stroke-width="9"/>`,
    shield: `<path d="M 0 -92 L 54 -68 L 48 -12 L 0 16 L -48 -12 L -54 -68 Z" fill="${palette.light}" stroke="${stroke}" stroke-width="9" stroke-linejoin="round"/>`,
    mountain: `<path d="M -58 -8 L -18 -88 L 16 -40 L 42 -70 L 66 -8 Z" fill="url(#bodyGrad)" stroke="${stroke}" stroke-width="9" stroke-linejoin="round"/>`,
    swords: `<path d="M -10 -92 L 40 -92 L 30 -30 L 10 -6 Z" fill="${palette.light}" stroke="${stroke}" stroke-width="9" stroke-linejoin="round"/>`,
    skull: `<circle cx="0" cy="-48" r="46" fill="${palette.light}" stroke="${stroke}" stroke-width="9"/><circle cx="-16" cy="-52" r="10" fill="${stroke}"/><circle cx="16" cy="-52" r="10" fill="${stroke}"/>`,
    bug: `<circle cx="0" cy="-46" r="44" fill="${palette.light}" stroke="${stroke}" stroke-width="9"/><circle cx="0" cy="-46" r="18" fill="${palette.accent}"/>`,
    gem: `<path d="M 0 -96 L 44 -52 L 20 6 L -20 6 L -44 -52 Z" fill="${palette.light}" stroke="${stroke}" stroke-width="9" stroke-linejoin="round"/>`,
    ghost: `<path d="M -40 4 C -46 -58 -22 -94 0 -98 C 22 -94 46 -58 40 4 C 22 -14 12 -10 0 6 C -12 -10 -22 -14 -40 4 Z" fill="${palette.light}" stroke="${stroke}" stroke-width="9"/>`,
    wind: `<path d="M -52 -62 C -12 -92 36 -84 42 -52 C 46 -28 16 -22 -6 -32 M -66 -22 C -10 -46 34 -34 56 -8 M -56 6 C -18 -6 18 0 36 18" fill="none" stroke="${palette.light}" stroke-width="12" stroke-linecap="round"/>`,
    eye: `<circle cx="0" cy="-46" r="44" fill="${palette.light}" stroke="${stroke}" stroke-width="9"/><circle cx="0" cy="-46" r="20" fill="${palette.accent}"/><circle cx="0" cy="-46" r="8" fill="${stroke}"/>`,
    circle: `<circle cx="0" cy="-46" r="42" fill="${palette.light}" stroke="${stroke}" stroke-width="9"/>`,
  };
  const tip = tipByIcon[theme.icon] ?? tipByIcon.circle;
  return `
    <g transform="translate(${dir * 130} 90) rotate(${dir * 18})">
      <path d="M 0 0 C ${dir * 120} 60 ${dir * 170} 24 ${dir * 150} -46" fill="none" stroke="url(#bodyGrad)" stroke-width="42" stroke-linecap="round"/>
      <path d="M 0 0 C ${dir * 120} 60 ${dir * 170} 24 ${dir * 150} -46" fill="none" stroke="${stroke}" stroke-width="10" opacity="0.35" stroke-linecap="round"/>
      <g transform="translate(${dir * 152} -96) rotate(${dir * 14})">${tip}</g>
    </g>`;
}

function buildDemoSvg(request: ImageRequest): string {
  const type = (request.meta?.type ?? "normal") as PokemonType;
  const style = (request.meta?.style ?? "cute") as CreatureStyle;
  const frame = (request.meta?.frame ?? "illustration-rare") as CardFrame;
  const theme = TYPE_THEMES[type];
  const referencePalette = (request.palette ?? []).filter((color) => /^#[0-9a-fA-F]{6}$/.test(color));
  const palette: Palette = {
    base: theme.base,
    light: theme.light,
    deep: theme.deep,
    accent: referencePalette[0] ?? theme.gradient[1],
  };
  const rng = createRng(
    stableSeed(String(request.seed), type, style, frame, request.meta?.name ?? "", referencePalette.join(",")),
  );
  const variant = Math.floor(rng() * 3);
  const bodyScale = 0.92 + rng() * 0.16;
  const stroke = esc(theme.deep);
  const eyeNarrow = style === "fierce";
  const robotic = style === "robotic";

  const styleExtras: string[] = [];
  if (style === "mystical") {
    styleExtras.push(
      `<ellipse cx="512" cy="210" rx="188" ry="34" fill="none" stroke="${theme.light}" stroke-width="8" opacity="0.55"/>`,
      `<path d="M 512 138 L 524 168 L 556 170 L 530 188 L 540 220 L 512 202 L 484 220 L 494 188 L 468 170 L 500 168 Z" fill="${theme.light}" opacity="0.9"/>`,
    );
  }
  if (style === "ancient") {
    styleExtras.push(
      `<circle cx="420" cy="620" r="26" fill="${theme.gradient[1]}" opacity="0.5"/>`,
      `<circle cx="600" cy="660" r="34" fill="${theme.gradient[1]}" opacity="0.4"/>`,
      `<path d="M 470 540 L 500 580 L 478 612" fill="none" stroke="${stroke}" stroke-width="7" opacity="0.45"/>`,
    );
  }
  if (style === "elemental") {
    styleExtras.push(
      `<path d="M 250 560 C 330 420 694 420 774 560" fill="none" stroke="${theme.light}" stroke-width="10" opacity="0.5" stroke-dasharray="26 22" stroke-linecap="round"/>`,
      `<path d="M 310 690 C 400 760 624 760 714 690" fill="none" stroke="${theme.light}" stroke-width="8" opacity="0.35" stroke-dasharray="14 20" stroke-linecap="round"/>`,
    );
  }
  if (style === "cute") {
    styleExtras.push(
      `<g fill="${theme.light}" opacity="0.85"><path d="M 780 300 l 10 26 26 10 -26 10 -10 26 -10 -26 -26 -10 26 -10z"/><path d="M 214 360 l 8 20 20 8 -20 8 -8 20 -8 -20 -20 -8 20 -8z"/></g>`,
    );
  }
  if (style === "fierce") {
    styleExtras.push(
      `<path d="M 392 566 L 430 580 L 404 604 Z" fill="#ffffff" stroke="${stroke}" stroke-width="6" stroke-linejoin="round"/>`,
      `<path d="M 632 566 L 594 580 L 620 604 Z" fill="#ffffff" stroke="${stroke}" stroke-width="6" stroke-linejoin="round"/>`,
    );
  }

  const eyes = robotic
    ? `
      <rect x="-112" y="-224" width="224" height="78" rx="39" fill="${theme.deep}" opacity="0.92"/>
      <rect x="-88" y="-212" width="176" height="54" rx="27" fill="${theme.base}" opacity="0.35"/>
      <circle cx="-52" cy="-186" r="22" fill="${theme.light}"/><circle cx="52" cy="-186" r="22" fill="${theme.light}"/>
      <circle cx="-46" cy="-192" r="7" fill="#ffffff"/><circle cx="58" cy="-192" r="7" fill="#ffffff"/>`
    : `
      <ellipse cx="-54" cy="-192" rx="36" ry="${eyeNarrow ? 26 : 42}" fill="#ffffff" stroke="${stroke}" stroke-width="7"/>
      <ellipse cx="54" cy="-192" rx="36" ry="${eyeNarrow ? 26 : 42}" fill="#ffffff" stroke="${stroke}" stroke-width="7"/>
      <circle cx="-50" cy="-186" r="19" fill="${stroke}"/><circle cx="58" cy="-186" r="19" fill="${stroke}"/>
      <circle cx="-56" cy="-196" r="7" fill="#ffffff"/><circle cx="52" cy="-196" r="7" fill="#ffffff"/>
      ${
        eyeNarrow
          ? `<path d="M -96 -226 L -28 -208 M 96 -226 L 28 -208" stroke="${stroke}" stroke-width="10" stroke-linecap="round"/>`
          : `<ellipse cx="-96" cy="-146" rx="22" ry="12" fill="${theme.light}" opacity="0.7"/><ellipse cx="96" cy="-146" rx="22" ry="12" fill="${theme.light}" opacity="0.7"/>`
      }`;

  const frameRing =
    frame === "gold-secret"
      ? `<rect x="26" y="26" width="972" height="972" rx="58" fill="none" stroke="#F6D77A" stroke-width="10" opacity="0.55"/>`
      : frame === "special-art"
        ? `<rect x="30" y="30" width="964" height="964" rx="54" fill="none" stroke="${theme.light}" stroke-width="6" opacity="0.35"/>`
        : "";

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="1024" height="1024" role="img" aria-label="Ilustración de demostración">
  <defs>
    <radialGradient id="sky" cx="50%" cy="38%" r="78%">
      <stop offset="0%" stop-color="${theme.light}"/>
      <stop offset="46%" stop-color="${theme.base}"/>
      <stop offset="100%" stop-color="${theme.deep}"/>
    </radialGradient>
    <linearGradient id="bodyGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${theme.light}"/>
      <stop offset="100%" stop-color="${theme.base}"/>
    </linearGradient>
    <radialGradient id="glow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.7"/>
      <stop offset="100%" stop-color="#ffffff" stop-opacity="0"/>
    </radialGradient>
    <filter id="soft" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="28"/></filter>
  </defs>
  <rect width="1024" height="1024" fill="url(#sky)"/>
  <circle cx="512" cy="420" r="330" fill="url(#glow)" filter="url(#soft)" opacity="0.65"/>
  <path d="M 0 800 C 190 690 310 760 470 724 C 640 686 812 730 1024 660 L 1024 1024 L 0 1024 Z" fill="${theme.deep}" opacity="0.42"/>
  <path d="M 0 880 C 250 792 470 850 680 810 C 840 780 950 806 1024 790 L 1024 1024 L 0 1024 Z" fill="${theme.deep}" opacity="0.5"/>
  ${stars(rng, 26, palette)}
  <ellipse cx="512" cy="832" rx="230" ry="46" fill="${theme.deep}" opacity="0.45"/>
  <g transform="translate(512 566) scale(${bodyScale.toFixed(3)})">
    ${tail(rng, type, palette, stroke)}
    ${ears(rng, variant, palette, stroke)}
    <ellipse cx="-128" cy="90" rx="48" ry="72" transform="rotate(18 -128 90)" fill="url(#bodyGrad)" stroke="${stroke}" stroke-width="10"/>
    <ellipse cx="128" cy="90" rx="48" ry="72" transform="rotate(-18 128 90)" fill="url(#bodyGrad)" stroke="${stroke}" stroke-width="10"/>
    <ellipse cx="0" cy="58" rx="150" ry="162" fill="url(#bodyGrad)" stroke="${stroke}" stroke-width="11"/>
    <ellipse cx="0" cy="90" rx="88" ry="104" fill="${theme.light}" opacity="0.62"/>
    <ellipse cx="-88" cy="204" rx="62" ry="40" fill="url(#bodyGrad)" stroke="${stroke}" stroke-width="10"/>
    <ellipse cx="88" cy="204" rx="62" ry="40" fill="url(#bodyGrad)" stroke="${stroke}" stroke-width="10"/>
    <circle cx="0" cy="-166" r="146" fill="url(#bodyGrad)" stroke="${stroke}" stroke-width="11"/>
    <path d="M -40 -300 L 0 -332 L 40 -300 L 0 -272 Z" fill="${theme.light}" opacity="0.85"/>
    ${eyes}
    <path d="M -26 -122 Q 0 -98 26 -122" fill="none" stroke="${stroke}" stroke-width="9" stroke-linecap="round"/>
    ${robotic ? `<path d="M -110 -24 L -110 66 M 110 -24 L 110 66 M -40 48 L 40 48" stroke="${stroke}" stroke-width="7" opacity="0.45" stroke-linecap="round"/>` : ""}
    <path d="M -52 -252 L -20 -330" stroke="${stroke}" stroke-width="9" stroke-linecap="round"/>
    <circle cx="-18" cy="-342" r="18" fill="${theme.light}" stroke="${stroke}" stroke-width="8"/>
  </g>
  ${styleExtras.join("")}
  ${frameRing}
</svg>`;
}

export function createDemoProvider(): ImageProvider {
  return {
    id: "demo",
    label: "Modo demo",
    model: "procedural-svg",
    configured: true,
    async generate(request: ImageRequest): Promise<ImageResult> {
      const startedAt = Date.now();
      const svg = buildDemoSvg(request);
      return {
        data: Buffer.from(svg, "utf8"),
        mime: "image/svg+xml",
        provider: "demo",
        model: "procedural-svg",
        latencyMs: Math.max(1, Date.now() - startedAt),
      };
    },
  };
}

export { buildDemoSvg };
