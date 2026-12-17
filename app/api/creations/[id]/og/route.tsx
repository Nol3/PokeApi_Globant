import { ImageResponse } from "next/og";
import { creationIdSchema } from "@/lib/validation";
import { getStore } from "@/lib/server/store";
import { FRAME_META, TYPE_LABEL, TYPE_THEMES } from "@/lib/shared/pokemon";
import { cardChrome } from "@/lib/card-chrome";
import { normalizeLocale, translate, type Locale } from "@/lib/i18n/dictionary";
import type { CreationMeta } from "@/lib/server/store/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const WIDTH = 1200;
const HEIGHT = 630;
const IMMUTABLE = "public, max-age=31536000, immutable";

/** Idioma de la imagen: `?lang=en` manda; si no, cookie `pf_lang`; por defecto español. */
function resolveLocale(request: Request): Locale {
  const url = new URL(request.url);
  const fromQuery = url.searchParams.get("lang");
  if (fromQuery) return normalizeLocale(fromQuery);
  const cookieHeader = request.headers.get("cookie") || "";
  const match = /(?:^|;\s*)pf_lang=([^;]+)/.exec(cookieHeader);
  return normalizeLocale(match ? decodeURIComponent(match[1]) : null);
}

function fallbackImage(locale: Locale, cacheControl: string): Response {
  const chrome = cardChrome(locale);
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: 72,
          background: "linear-gradient(135deg, #060812 0%, #0d1428 55%, #1a1030 100%)",
          color: "#ffffff",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", fontSize: 22, letterSpacing: 4, color: "#fbbf24" }}>
          POKÉFORGE AI
        </div>
        <div style={{ display: "flex", fontSize: 72, fontWeight: 800, marginTop: 18 }}>
          {chrome.og.fallbackHeadline}
        </div>
        <div style={{ display: "flex", fontSize: 32, color: "#fcd34d", marginTop: 12 }}>
          {chrome.og.fallbackSub}
        </div>
        <div style={{ display: "flex", fontSize: 24, color: "#cbd5e1", marginTop: 28 }}>
          {chrome.og.fallbackLine}
        </div>
      </div>
    ),
    { width: WIDTH, height: HEIGHT, headers: { "Cache-Control": cacheControl } },
  );
}

function shareImage(
  creation: CreationMeta,
  image: { data: Buffer; mime: string } | null,
  locale: Locale,
): Response {
  const chrome = cardChrome(locale);
  const theme = TYPE_THEMES[creation.type];
  const frameLabel = translate(locale, FRAME_META[creation.frame].label);
  const typeLabel = translate(locale, TYPE_LABEL[creation.type]);
  const name = creation.name.length > 24 ? `${creation.name.slice(0, 23)}…` : creation.name;
  const moves = creation.creature.moves.slice(0, 2);
  const rarityLabel = translate(locale, creation.creature.rarity.label);
  const metaLine = frameLabel === rarityLabel ? frameLabel : `${frameLabel} · ${rarityLabel}`;
  const isRaster =
    image !== null && image.mime.startsWith("image/") && image.mime !== "image/svg+xml";
  const artSrc = isRaster ? `data:${image.mime};base64,${image.data.toString("base64")}` : null;
  const initial = creation.name.trim().charAt(0).toUpperCase() || "?";
  const abilityLine = `${chrome.og.abilityPrefix} ${creation.creature.ability.name}`;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          padding: "56px 64px",
          background: "linear-gradient(135deg, #060812 0%, #0d1428 55%, #1a1030 100%)",
          color: "#ffffff",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", flex: 1, paddingRight: 40 }}>
          <div style={{ display: "flex", fontSize: 20, letterSpacing: 4, color: "#fbbf24" }}>
            {chrome.og.cardEyebrow}
          </div>
          <div style={{ display: "flex", fontSize: 78, fontWeight: 800, lineHeight: 1.05, marginTop: 14 }}>
            {name}
          </div>
          <div style={{ display: "flex", fontSize: 30, color: "#fcd34d", marginTop: 14 }}>
            {`${typeLabel} · ${frameLabel} · ${creation.creature.hp} ${chrome.hp}`}
          </div>
          <div style={{ display: "flex", flexDirection: "column", marginTop: 26 }}>
            <div style={{ display: "flex", fontSize: 23, color: "#cbd5e1" }}>{abilityLine}</div>
            {moves.map((move) => (
              <div
                key={move.name}
                style={{ display: "flex", fontSize: 23, color: "#e2e8f0", marginTop: 8 }}
              >
                {`${move.name} — ${move.damage}`}
              </div>
            ))}
          </div>
          <div style={{ display: "flex", alignItems: "center", marginTop: 34 }}>
            <div
              style={{
                display: "flex",
                padding: "12px 22px",
                borderRadius: 14,
                background: "#fbbf24",
                color: "#0f172a",
                fontSize: 24,
                fontWeight: 700,
              }}
            >
              {chrome.og.cta}
            </div>
            <div style={{ display: "flex", fontSize: 22, color: "#ffffff", marginLeft: 20 }}>
              poke-api-9egb.vercel.app
            </div>
          </div>
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            width: 360,
            height: 506,
            padding: 12,
            borderRadius: 26,
            background: `linear-gradient(150deg, ${theme.light} 0%, ${theme.base} 45%, ${theme.deep} 100%)`,
            boxShadow: "0 24px 60px rgba(0,0,0,0.55)",
          }}
        >
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              flex: 1,
              borderRadius: 16,
              background: "#f8f5ea",
              color: "#1e293b",
              padding: 12,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div style={{ display: "flex", fontSize: 28, fontWeight: 800, color: "#0f172a" }}>
                {name}
              </div>
              <div style={{ display: "flex", fontSize: 16, fontWeight: 700, color: theme.deep }}>
                {`${chrome.hp} ${creation.creature.hp}`}
              </div>
            </div>
            {artSrc ? (
              <img
                src={artSrc}
                width={312}
                height={236}
                alt=""
                style={{ objectFit: "cover", borderRadius: 10, marginTop: 8 }}
              />
            ) : (
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  width: 312,
                  height: 236,
                  marginTop: 8,
                  borderRadius: 10,
                  background: `linear-gradient(150deg, ${theme.light}, ${theme.base} 55%, ${theme.deep})`,
                  color: "#ffffff",
                  fontSize: 120,
                  fontWeight: 800,
                }}
              >
                {initial}
              </div>
            )}
            <div style={{ display: "flex", fontSize: 15, marginTop: 10, color: theme.deep, fontWeight: 700 }}>
              {metaLine}
            </div>
            <div style={{ display: "flex", fontSize: 19, fontWeight: 700, color: "#0f172a", marginTop: 6 }}>
              {abilityLine}
            </div>
            {moves.map((move) => (
              <div
                key={move.name}
                style={{ display: "flex", justifyContent: "space-between", fontSize: 20, marginTop: 6 }}
              >
                <span style={{ display: "flex", color: "#1e293b" }}>{move.name}</span>
                <span style={{ display: "flex", fontWeight: 800, color: "#0f172a" }}>{move.damage}</span>
              </div>
            ))}
            <div style={{ display: "flex", fontSize: 12, color: "#64748b", marginTop: "auto" }}>
              {chrome.og.illustrator}
            </div>
          </div>
        </div>
      </div>
    ),
    { width: WIDTH, height: HEIGHT, headers: { "Cache-Control": IMMUTABLE } },
  );
}

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const locale = resolveLocale(request);
  try {
    const { id } = await params;
    const parsed = creationIdSchema.safeParse(id);
    if (!parsed.success) return fallbackImage(locale, "public, max-age=60");

    const store = getStore();
    const creation = await store.getCreation(parsed.data);
    if (!creation) return fallbackImage(locale, "public, max-age=300");
    const image = await store.getImage(parsed.data).catch(() => null);

    return shareImage(creation, image, locale);
  } catch (error) {
    console.error("[og] no se pudo renderizar la imagen social", error);
    return fallbackImage(locale, "public, max-age=60");
  }
}
