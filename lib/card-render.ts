import { FRAME_META, TYPE_THEMES } from "./shared/pokemon";
import { cardChrome } from "./card-chrome";
import { translate, type Locale } from "./i18n/dictionary";
import type { CreationView } from "./shared/types";

/**
 * Exportación de la carta TCG a PNG en alta resolución.
 * Se dibuja de forma programática en <canvas> con las mismas proporciones y
 * tokens visuales que el componente TcgCard (63:88). La ilustración se carga
 * desde el mismo origen (API o data URL), por lo que no hay problemas de CORS.
 */

const W = 630;
const H = 880;
const CARD_RADIUS = 30;

type Ctx = CanvasRenderingContext2D;

export interface RenderCardOptions {
  /** Escala de salida: 2.5 → 1575 × 2200 px. */
  scale?: number;
  displayFont?: string;
  bodyFont?: string;
  /** Idioma de las etiquetas fijas de la carta (PS/Habilidad/Debilidad/Retirada). */
  locale?: Locale;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "").trim();
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((char) => char + char)
          .join("")
      : clean.padEnd(6, "0").slice(0, 6);
  const value = Number.parseInt(full, 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

function mix(a: string, b: string, t: number): string {
  const [ar, ag, ab] = hexToRgb(a);
  const [br, bg, bb] = hexToRgb(b);
  const c = (x: number, y: number) => Math.round(x + (y - x) * t);
  return `rgb(${c(ar, br)}, ${c(ag, bg)}, ${c(ab, bb)})`;
}

function alpha(hex: string, a: number): string {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${a})`;
}

function roundRect(ctx: Ctx, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, Math.max(0, Math.min(r, w / 2, h / 2)));
}

function fitText(ctx: Ctx, text: string, maxWidth: number): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let result = text;
  while (result.length > 1 && ctx.measureText(`${result}…`).width > maxWidth) {
    result = result.slice(0, -1);
  }
  return `${result.trimEnd()}…`;
}

function wrapLines(ctx: Ctx, text: string, maxWidth: number, maxLines = 3): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth || !current) {
      current = candidate;
    } else {
      lines.push(current);
      current = word;
      if (lines.length === maxLines) break;
    }
  }
  if (lines.length < maxLines && current) lines.push(current);
  if (lines.length === maxLines && current && lines[maxLines - 1] !== current) {
    // Si quedan palabras, añade puntos suspensivos a la última línea.
    const consumed = lines.join(" ");
    if (consumed.length < text.length) {
      lines[maxLines - 1] = fitText(ctx, `${lines[maxLines - 1]} ${current}`, maxWidth);
    }
  }
  return lines;
}

function drawStar(
  ctx: Ctx,
  cx: number,
  cy: number,
  outer: number,
  inner: number,
  points: number,
  rotation = -Math.PI / 2,
): void {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i += 1) {
    const radius = i % 2 === 0 ? outer : inner;
    const angle = rotation + (i * Math.PI) / points;
    const x = cx + Math.cos(angle) * radius;
    const y = cy + Math.sin(angle) * radius;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function drawEnergyOrb(
  ctx: Ctx,
  cx: number,
  cy: number,
  r: number,
  type: CreationView["type"],
): void {
  const theme = TYPE_THEMES[type];
  const gradient = ctx.createRadialGradient(cx - r * 0.32, cy - r * 0.36, r * 0.08, cx, cy, r * 1.08);
  gradient.addColorStop(0, "#ffffff");
  gradient.addColorStop(0.2, theme.light);
  gradient.addColorStop(0.6, theme.base);
  gradient.addColorStop(1, theme.deep);
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = gradient;
  ctx.fill();
  ctx.lineWidth = Math.max(0.8, r * 0.09);
  ctx.strokeStyle = "rgba(255,255,255,0.4)";
  ctx.stroke();
  drawStar(ctx, cx, cy, r * 0.52, r * 0.2, 4);
  ctx.fillStyle = "rgba(255,255,255,0.95)";
  ctx.fill();
  ctx.restore();
}

async function loadImage(src: string): Promise<HTMLImageElement> {
  const image = new Image();
  image.crossOrigin = "anonymous";
  image.decoding = "async";
  image.src = src;
  if (typeof image.decode === "function") {
    try {
      await image.decode();
      return image;
    } catch {
      /* algunos navegadores fallan en decode() para SVG; probamos onload */
    }
  }
  await new Promise<void>((resolve, reject) => {
    image.onload = () => resolve();
    image.onerror = () => reject(new Error("No se pudo cargar la ilustración para exportar la carta."));
  });
  return image;
}

function drawCoverImage(
  ctx: Ctx,
  image: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number,
): void {
  const iw = image.naturalWidth || 1024;
  const ih = image.naturalHeight || 1024;
  const scale = Math.max(w / iw, h / ih);
  const dw = iw * scale;
  const dh = ih * scale;
  const dx = x - (dw - w) * 0.5;
  // Ligeramente sesgado hacia arriba: conserva cabezas/astas y recorta antes las patas.
  const dy = y - (dh - h) * 0.42;

  ctx.save();
  roundRect(ctx, x, y, w, h, radius);
  ctx.clip();
  ctx.fillStyle = "#080d1b";
  ctx.fillRect(x, y, w, h);
  ctx.drawImage(image, dx, dy, dw, dh);

  // Brillo diagonal sutil sobre la ilustración (paridad con la capa .tcg-foil)
  const sheen = ctx.createLinearGradient(x, y, x + w, y + h);
  sheen.addColorStop(0.1, "rgba(255,255,255,0)");
  sheen.addColorStop(0.36, "rgba(255,255,255,0.15)");
  sheen.addColorStop(0.46, "rgba(255,190,255,0.09)");
  sheen.addColorStop(0.56, "rgba(140,255,244,0.08)");
  sheen.addColorStop(0.74, "rgba(255,255,255,0)");
  ctx.fillStyle = sheen;
  ctx.fillRect(x, y, w, h);

  const vignette = ctx.createLinearGradient(0, y + h * 0.62, 0, y + h);
  vignette.addColorStop(0, "rgba(0,0,0,0)");
  vignette.addColorStop(1, "rgba(0,0,0,0.22)");
  ctx.fillStyle = vignette;
  ctx.fillRect(x, y, w, h);
  ctx.restore();
}

export function resolveDisplayFont(): string {
  if (typeof window === "undefined") return "'Outfit', 'Segoe UI', sans-serif";
  const value = getComputedStyle(document.documentElement)
    .getPropertyValue("--font-outfit")
    .trim();
  return value ? `${value}, 'Outfit', 'Segoe UI', sans-serif` : "'Outfit', 'Segoe UI', sans-serif";
}

function resolveBodyFont(): string {
  if (typeof window === "undefined") return "'Inter', 'Segoe UI', sans-serif";
  const value = getComputedStyle(document.documentElement)
    .getPropertyValue("--font-inter")
    .trim();
  return value ? `${value}, 'Inter', 'Segoe UI', sans-serif` : "'Inter', 'Segoe UI', sans-serif";
}

export async function renderCreationCardPng(
  creation: CreationView,
  options: RenderCardOptions = {},
): Promise<Blob> {
  const scale = options.scale ?? 2.5;
  const locale = options.locale ?? "es";
  const chrome = cardChrome(locale);
  const rarityLabel = translate(locale, creation.creature.rarity.label).toUpperCase();
  const displayFont = options.displayFont ?? resolveDisplayFont();
  const bodyFont = options.bodyFont ?? resolveBodyFont();
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(W * scale);
  canvas.height = Math.round(H * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Este navegador no permite exportar la carta a PNG.");
  ctx.scale(scale, scale);

  const theme = TYPE_THEMES[creation.type];
  const frame = FRAME_META[creation.frame];
  const layout = frame.layout;
  const creature = creation.creature;
  const isFullArt = layout === "fullart";
  const isGold = layout === "gold";
  const isSpecialLike = isFullArt || isGold;

  const ink = isGold ? "#FBF0CF" : "#FFFFFF";
  const inkSoft = isGold ? "rgba(251,240,207,0.82)" : "rgba(255,255,255,0.82)";
  const inkFaint = isGold ? "rgba(251,240,207,0.6)" : "rgba(255,255,255,0.6)";
  const rarityColor = isGold ? "#F8E7A5" : "#FDE68A";

  const image = await loadImage(creation.imageDataUrl ?? creation.imageUrl);

  // Fondo de la carta
  ctx.save();
  roundRect(ctx, 0, 0, W, H, CARD_RADIUS);
  ctx.clip();
  ctx.fillStyle = "#070b15";
  ctx.fillRect(0, 0, W, H);

  if (layout === "classic" || layout === "illustration") {
    const outer = ctx.createLinearGradient(20, 10, W - 30, H);
    if (layout === "classic") {
      outer.addColorStop(0, mix(theme.light, "#ffffff", 0.55));
      outer.addColorStop(0.4, theme.base);
      outer.addColorStop(1, theme.deep);
    } else {
      outer.addColorStop(0, "#b8c4ff");
      outer.addColorStop(0.22, "#ffb7ec");
      outer.addColorStop(0.45, "#9ef4ff");
      outer.addColorStop(0.68, "#ffe9a8");
      outer.addColorStop(1, "#c8b6ff");
    }
    ctx.fillStyle = outer;
    ctx.fillRect(0, 0, W, H);

    const inset = layout === "classic" ? 15 : 14;
    const innerGradient = ctx.createLinearGradient(0, 0, W, H);
    innerGradient.addColorStop(0, "#121a33");
    innerGradient.addColorStop(0.48, "#0a0f1e");
    innerGradient.addColorStop(1, mix(theme.deep, "#070b16", 0.35));
    roundRect(ctx, inset, inset, W - inset * 2, H - inset * 2, 21);
    ctx.fillStyle = innerGradient;
    ctx.fill();
    ctx.save();
    roundRect(ctx, inset, inset, W - inset * 2, H - inset * 2, 21);
    ctx.clip();
    const glow = ctx.createRadialGradient(W / 2, 40, 20, W / 2, 40, 430);
    glow.addColorStop(0, alpha(theme.base, 0.3));
    glow.addColorStop(1, alpha(theme.base, 0));
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, 520);
    ctx.restore();
    roundRect(ctx, inset, inset, W - inset * 2, H - inset * 2, 21);
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = "rgba(255,255,255,0.1)";
    ctx.stroke();
  } else if (isGold) {
    const gold = ctx.createLinearGradient(0, 0, W, H);
    gold.addColorStop(0, "#f8e7a5");
    gold.addColorStop(0.24, "#b98a2b");
    gold.addColorStop(0.48, "#fdf3c4");
    gold.addColorStop(0.72, "#9c6f1d");
    gold.addColorStop(1, "#f4dc8a");
    ctx.fillStyle = gold;
    ctx.fillRect(0, 0, W, H);
    // Filigrana sutil en el marco dorado
    ctx.strokeStyle = "rgba(90,60,10,0.35)";
    ctx.lineWidth = 2;
    roundRect(ctx, 8, 8, W - 16, H - 16, 24);
    ctx.stroke();
    ctx.strokeStyle = "rgba(255,246,200,0.5)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (let i = 0; i < 36; i += 1) {
      const t = i / 36;
      const x = 14 + t * (W - 28);
      const y = 14 + Math.sin(t * Math.PI * 4) * 3;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  } else {
    ctx.fillStyle = "#060a16";
    ctx.fillRect(0, 0, W, H);
  }

  // Ilustración
  if (layout === "classic") {
    drawCoverImage(ctx, image, 28.5, 79, W - 57, 384, 15.5);
  } else if (layout === "illustration") {
    drawCoverImage(ctx, image, 28.5, 77, W - 57, 406, 16);
  } else if (isFullArt) {
    drawCoverImage(ctx, image, 0, 0, W, H, 0);
  } else if (isGold) {
    drawCoverImage(ctx, image, 18, 18, W - 36, H - 36, 20);
  }

  if (layout === "classic" || layout === "illustration") {
    const artRect: [number, number, number, number, number] =
      layout === "classic" ? [28.5, 79, W - 57, 384, 15.5] : [28.5, 77, W - 57, 406, 16];
    roundRect(ctx, artRect[0], artRect[1], artRect[2], artRect[3], artRect[4]);
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = "rgba(255,255,255,0.34)";
    ctx.stroke();
  }

  // Scrims para los acabados a sangre
  if (isSpecialLike) {
    const topScrim = ctx.createLinearGradient(0, 0, 386, 0);
    topScrim.addColorStop(0, "rgba(0,0,0,0.48)");
    topScrim.addColorStop(0.55, "rgba(0,0,0,0.18)");
    topScrim.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = topScrim;
    ctx.fillRect(0, 0, W, 132);
    const bottomScrim = ctx.createLinearGradient(0, 300, 0, H);
    if (isGold) {
      bottomScrim.addColorStop(0, "rgba(14,9,3,0)");
      bottomScrim.addColorStop(0.42, "rgba(14,9,3,0.78)");
      bottomScrim.addColorStop(1, "rgba(14,9,3,0.95)");
    } else {
      bottomScrim.addColorStop(0, "rgba(5,8,18,0)");
      bottomScrim.addColorStop(0.42, "rgba(5,8,18,0.82)");
      bottomScrim.addColorStop(1, "rgba(5,8,18,0.96)");
    }
    ctx.fillStyle = bottomScrim;
    ctx.fillRect(0, 290, W, H - 290);
  }

  // ------- Cabecera -------
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  ctx.shadowColor = "rgba(0,0,0,0.55)";
  ctx.shadowBlur = 12;
  ctx.shadowOffsetY = 2;
  ctx.fillStyle = ink;

  const orbR = 15.5;
  const orbX = W - 43;
  const orbY = 45;
  ctx.font = `800 32px ${displayFont}`;
  const hpText = String(creature.hp);
  const hpWidth = ctx.measureText(hpText).width;
  ctx.font = `700 15px ${displayFont}`;
  const psWidth = ctx.measureText(chrome.hp).width;
  ctx.font = `800 37px ${displayFont}`;
  const nameMax = W - 60 - (hpWidth + psWidth + orbR * 2 + 40) - 24;
  ctx.fillText(fitText(ctx, creation.name, nameMax), 30, 45);

  ctx.textAlign = "right";
  ctx.font = `800 32px ${displayFont}`;
  ctx.fillText(hpText, orbX - orbR - 10, 46);
  ctx.font = `700 15px ${displayFont}`;
  ctx.fillStyle = inkSoft;
  ctx.fillText(chrome.hp, orbX - orbR - 10 - hpWidth - 6, 44);
  ctx.shadowColor = "transparent";
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  drawEnergyOrb(ctx, orbX, orbY, orbR, creation.type);

  // ------- Medición del bloque de información -------
  const PAD_X = 40;
  const contentW = W - PAD_X * 2;
  const descFont = `500 12.8px ${bodyFont}`;
  const moveDescFont = `500 12.4px ${bodyFont}`;
  const moveNameFont = `700 17.5px ${displayFont}`;
  const damageFont = `800 19px ${displayFont}`;
  const abilityNameFont = `800 16px ${displayFont}`;
  const tagFont = `800 8.8px ${bodyFont}`;
  const rarityFont = `700 10.2px ${bodyFont}`;
  const statsFont = `600 11.2px ${bodyFont}`;
  const flavorFont = `italic 500 12.6px Georgia, "Times New Roman", serif`;
  const colophonFont = `600 8.6px ${bodyFont}`;

  ctx.font = descFont;
  const abilityLines = wrapLines(ctx, creature.ability.description, contentW - 26, 2);
  ctx.font = moveDescFont;
  const moveLines = creature.moves.map((move) => wrapLines(ctx, move.description, contentW - 2, 2));
  ctx.font = flavorFont;
  const flavorLines = wrapLines(ctx, creature.flavor, contentW, 2);

  const abilityBoxH = 9 + 19 + abilityLines.length * 16.4 + 8;
  const moveHeights = moveLines.map((lines) => 25 + lines.length * 16 + 7 + (lines.length > 0 ? 2 : 0));
  const rarityH = 16;
  const statsH = 17;
  const flavorH = flavorLines.length * 15.8;
  const colophonH = 12;

  const contentH =
    rarityH +
    8 +
    abilityBoxH +
    9 +
    moveHeights[0] +
    5 +
    moveHeights[1] +
    10 +
    statsH +
    11 +
    (flavorH > 0 ? flavorH + 5 : 0) +
    colophonH;
  const panelPadTop = 13;
  const panelPadBottom = 12;
  const panelX = 26;
  const panelW = W - panelX * 2;
  const panelH = contentH + panelPadTop + panelPadBottom;
  const panelY = H - 23 - panelH;

  if (!isSpecialLike) {
    roundRect(ctx, panelX, panelY, panelW, panelH, 16);
    ctx.fillStyle = "rgba(7,11,22,0.93)";
    ctx.fill();
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = "rgba(255,255,255,0.13)";
    ctx.stroke();
  }

  let y = panelY + panelPadTop;

  // Fila de rareza
  ctx.font = rarityFont;
  ctx.fillStyle = inkFaint;
  ctx.textAlign = "left";
  ctx.fillText(fitText(ctx, creature.category.toUpperCase(), contentW - 190), PAD_X, y + rarityH / 2);

  ctx.fillStyle = rarityColor;
  ctx.textAlign = "right";
  ctx.fillText(rarityLabel, PAD_X + contentW, y + rarityH / 2);
  const rarityTextW = ctx.measureText(rarityLabel).width;
  let starX = PAD_X + contentW - rarityTextW - 10;
  for (let i = 0; i < creature.rarity.stars; i += 1) {
    drawStar(ctx, starX - 5, y + rarityH / 2, 5.2, 2.2, 5);
    ctx.fillStyle = rarityColor;
    ctx.fill();
    starX -= 12;
  }
  y += rarityH + 8;

  // Habilidad
  roundRect(ctx, PAD_X - 11, y, contentW + 22, abilityBoxH, 11);
  ctx.fillStyle = alpha(theme.base, 0.16);
  ctx.fill();
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = alpha(theme.base, 0.34);
  ctx.stroke();

  ctx.textAlign = "left";
  ctx.fillStyle = isGold ? "#F6DC8F" : theme.light;
  ctx.font = tagFont;
  const abilityTag = chrome.ability.toUpperCase();
  ctx.fillText(abilityTag, PAD_X, y + 16);
  const tagW = ctx.measureText(abilityTag).width;
  ctx.fillStyle = ink;
  ctx.font = abilityNameFont;
  ctx.fillText(fitText(ctx, creature.ability.name, contentW - tagW - 26), PAD_X + tagW + 8, y + 17);
  ctx.font = descFont;
  ctx.fillStyle = inkSoft;
  abilityLines.forEach((line, index) => {
    ctx.fillText(line, PAD_X, y + 34 + index * 16.4);
  });
  y += abilityBoxH + 9;

  // Ataques
  creature.moves.forEach((move, moveIndex) => {
    const orbRadius = 7.1;
    for (let i = 0; i < move.cost; i += 1) {
      drawEnergyOrb(ctx, PAD_X + orbRadius + i * (orbRadius * 2 + 3.5), y + 12, orbRadius, creation.type);
    }
    const nameX = PAD_X + move.cost * (orbRadius * 2 + 3.5) + 5;
    ctx.font = damageFont;
    const damageText = String(move.damage);
    const damageW = ctx.measureText(damageText).width;
    ctx.textAlign = "right";
    ctx.fillStyle = ink;
    ctx.fillText(damageText, PAD_X + contentW, y + 12);
    ctx.textAlign = "left";
    ctx.font = moveNameFont;
    ctx.fillText(fitText(ctx, move.name, contentW - (nameX - PAD_X) - damageW - 16), nameX, y + 12);
    y += 25;

    ctx.font = moveDescFont;
    ctx.fillStyle = inkSoft;
    moveLines[moveIndex].forEach((line, index) => {
      ctx.fillText(line, PAD_X, y + index * 16);
    });
    y += moveLines[moveIndex].length * 16 + 7;
    if (moveIndex < creature.moves.length - 1) {
      ctx.strokeStyle = "rgba(255,255,255,0.09)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(PAD_X, y + 1);
      ctx.lineTo(PAD_X + contentW, y + 1);
      ctx.stroke();
      y += 5 + 2;
    }
  });

  // Separador + stats
  y += 3;
  ctx.strokeStyle = isGold ? "rgba(248,231,165,0.25)" : "rgba(255,255,255,0.13)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(PAD_X, y);
  ctx.lineTo(PAD_X + contentW, y);
  ctx.stroke();
  y += 7;

  ctx.font = statsFont;
  ctx.fillStyle = inkFaint;
  ctx.textAlign = "left";
  const weakLabel = chrome.weakness;
  ctx.fillText(weakLabel, PAD_X, y + statsH / 2);
  const weakLabelW = ctx.measureText(weakLabel).width;
  drawEnergyOrb(ctx, PAD_X + weakLabelW + 15, y + statsH / 2, 6.6, creature.weakness.type);
  ctx.fillStyle = ink;
  ctx.font = `700 11.5px ${bodyFont}`;
  ctx.fillText(creature.weakness.multiplier, PAD_X + weakLabelW + 27, y + statsH / 2);
  ctx.font = statsFont;

  // Retirada (derecha)
  const retreatOrbR = 6.2;
  const retreatOrbGap = 15.5;
  for (let i = 0; i < creature.retreat; i += 1) {
    drawEnergyOrb(
      ctx,
      PAD_X + contentW - retreatOrbR - i * retreatOrbGap,
      y + statsH / 2,
      retreatOrbR,
      "normal",
    );
  }
  ctx.fillStyle = inkFaint;
  ctx.textAlign = "right";
  ctx.fillText(
    chrome.retreat,
    PAD_X + contentW - creature.retreat * retreatOrbGap - 2,
    y + statsH / 2,
  );
  ctx.textAlign = "left";
  y += statsH + 11;

  // Flavor
  if (flavorLines.length > 0) {
    ctx.font = flavorFont;
    ctx.fillStyle = inkSoft;
    flavorLines.forEach((line, index) => {
      ctx.fillText(line, PAD_X, y + index * 15.8);
    });
    y += flavorH + 5;
  }

  // Colofón
  ctx.font = colophonFont;
  ctx.fillStyle = inkFaint;
  ctx.textAlign = "left";
  ctx.fillText(creature.setCode.toUpperCase(), PAD_X, y + colophonH / 2);
  ctx.textAlign = "right";
  ctx.fillText("ILLUS. POKÉFORGE AI", PAD_X + contentW, y + colophonH / 2);

  // Borde interior de la carta
  ctx.restore(); // fin del clip principal
  ctx.save();
  roundRect(ctx, 1.5, 1.5, W - 3, H - 3, CARD_RADIUS - 1);
  ctx.lineWidth = 3;
  ctx.strokeStyle = isFullArt ? "rgba(255,255,255,0.16)" : "rgba(255,255,255,0.1)";
  ctx.stroke();
  ctx.restore();

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) throw new Error("No se pudo exportar la carta a PNG.");
  return blob;
}
