import { CREATURE_STYLES, POKEMON_TYPES, type CreatureStyle, type PokemonType } from "@/lib/shared/pokemon";
import { buildCreaturePrompt, stableSeed } from "@/lib/prompt";
import { generateCreature } from "@/lib/creature";
import { archetypeForType, inventCreatureName } from "@/lib/sets";
import { packDateKey, packOddsTable, packResetAt, packTierById, pickPackTier } from "@/lib/pack";
import { getImageProvider, ImageProviderError } from "@/lib/server/image";
import { getStore } from "@/lib/server/store";
import { getViewer } from "@/lib/server/session";
import { applyActorCookie, resolveActor } from "@/lib/server/actor";
import { checkRateLimit, getClientIp } from "@/lib/server/rate-limit";
import { errorResponse, jsonResponse, readJsonBody } from "@/lib/server/http";
import { toCreationView } from "@/lib/server/view";
import { createEditToken, hashEditToken } from "@/lib/server/edit-token";
import { todayPackKey } from "@/lib/server/pack-utils";

export const runtime = "nodejs";
export const maxDuration = 60;

async function findTodayPack(actorId: string, dateKey: string) {
  const recent = await getStore().listByOwner(actorId, { limit: 48 });
  return recent.find((item) => item.source === "pack" && todayPackKey(item, dateKey)) ?? null;
}

export async function GET(request: Request) {
  const viewer = await getViewer();
  const actor = resolveActor(request, viewer);
  const dateKey = packDateKey();
  const existing = await findTodayPack(actor.actorId, dateKey);
  return applyActorCookie(
    jsonResponse({
      openedToday: Boolean(existing),
      creation: existing ? toCreationView(existing) : null,
      odds: packOddsTable(),
      dateKey,
      resetAt: packResetAt(),
    }),
    actor,
  );
}

export async function POST(request: Request) {
  const ip = getClientIp(request.headers);
  const limit = Number(process.env.RATE_LIMIT_PACK || 20);
  const rate = checkRateLimit(
    `pack:${ip}`,
    Number.isFinite(limit) ? limit : 20,
    10 * 60 * 1000,
  );
  if (!rate.allowed) {
    return errorResponse(
      "Has alcanzado el límite de sobres por ahora. Vuelve a intentarlo en unos minutos.",
      429,
      "rate_limited",
      { "Retry-After": String(rate.retryAfterSec) },
    );
  }

  // El sobre diario no necesita cuerpo; aceptamos JSON vacío o sin cuerpo.
  const body = await readJsonBody(request).catch(() => ({ ok: true as const, value: {} }));
  if (!body.ok) {
    return errorResponse("El cuerpo de la petición debe ser JSON válido.", 400, "invalid_json");
  }

  const viewer = await getViewer();
  const actor = resolveActor(request, viewer);
  const dateKey = packDateKey();
  const existing = await findTodayPack(actor.actorId, dateKey);
  if (existing) {
    return applyActorCookie(
      jsonResponse({
        alreadyOpened: true,
        creation: toCreationView(existing),
        odds: packOddsTable(),
      }),
      actor,
    );
  }

  const provider = getImageProvider(process.env);
  if (!provider.configured) {
    return errorResponse(
      `El proveedor de imágenes (${provider.label}) no está configurado en el servidor.`,
      503,
      "provider_not_configured",
    );
  }

  const roll = Math.floor(Math.random() * 10000);
  const tier = packTierById(pickPackTier(roll));
  const seedValue = Math.floor(Math.random() * 1_000_000);
  const type = POKEMON_TYPES[(seedValue + roll) % POKEMON_TYPES.length] as PokemonType;
  const style = CREATURE_STYLES[(seedValue >> 3) % CREATURE_STYLES.length] as CreatureStyle;
  const name = inventCreatureName(type, seedValue);
  const archetype = archetypeForType(type);
  const description = `Carta sorpresa del sobre diario: ${archetype}.`;

  const input = { name, description, type, style, frame: tier.frame };
  const prompt = `${buildCreaturePrompt(input)} Daily pack surprise card: make this creature feel like a lucky pull.`;
  const creature = generateCreature(input);
  const portrait = tier.frame === "special-art" || tier.frame === "gold-secret";
  const width = portrait ? 832 : 1152;
  const height = portrait ? 1152 : 768;
  const seed = stableSeed(name.toLowerCase(), description, type, style, tier.frame, String(Date.now()));

  try {
    const result = await provider.generate({
      prompt,
      width,
      height,
      seed,
      meta: { name, type, style, frame: tier.frame },
    });
    const editToken = createEditToken();
    const saved = await getStore().saveCreation({
      ownerId: actor.actorId,
      ownerName: actor.actorName,
      source: "pack",
      name,
      type,
      style,
      frame: tier.frame,
      description,
      prompt,
      creature,
      provider: result.provider,
      model: result.model,
      latencyMs: result.latencyMs,
      imageMime: result.mime,
      image: { data: result.data, mime: result.mime },
      reference: null,
      set: null,
      editTokenHash: hashEditToken(editToken),
    });
    const imageDataUrl = `data:${result.mime};base64,${result.data.toString("base64")}`;
    return applyActorCookie(
      jsonResponse(
        {
          alreadyOpened: false,
          creation: toCreationView(saved, { imageDataUrl }),
          editToken,
          tier: tier.id,
          stars: tier.stars,
          roll,
          odds: packOddsTable(),
        },
        201,
      ),
      actor,
    );
  } catch (error) {
    if (error instanceof ImageProviderError) {
      return errorResponse(error.message, error.status, error.code);
    }
    console.error("[pack] unexpected error", error);
    return errorResponse(
      "No se pudo abrir el sobre. Inténtalo de nuevo en unos segundos.",
      500,
      "pack_failed",
    );
  }
}
