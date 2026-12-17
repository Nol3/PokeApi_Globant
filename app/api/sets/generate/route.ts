import { randomUUID } from "node:crypto";
import { cleanText, firstIssueMessage, setGenerateSchema } from "@/lib/validation";
import { buildCreaturePrompt, stableSeed } from "@/lib/prompt";
import { generateCreature } from "@/lib/creature";
import { buildSetBriefs, setCodePrefix, SET_SIZE } from "@/lib/sets";
import { getImageProvider, ImageProviderError } from "@/lib/server/image";
import { getStore } from "@/lib/server/store";
import { getViewer } from "@/lib/server/session";
import { applyActorCookie, resolveActor } from "@/lib/server/actor";
import { checkRateLimit, getClientIp } from "@/lib/server/rate-limit";
import { errorResponse, jsonResponse, readJsonBody } from "@/lib/server/http";
import { toCreationView } from "@/lib/server/view";
import { createEditToken, hashEditToken } from "@/lib/server/edit-token";
import type { CreationView } from "@/lib/shared/types";

export const runtime = "nodejs";
export const maxDuration = 60;

async function mapWithConcurrency<T, R>(
  items: T[],
  limit: number,
  worker: (item: T, index: number) => Promise<R>,
): Promise<R[]> {
  const results = new Array<R>(items.length);
  let cursor = 0;
  const runners = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (cursor < items.length) {
      const index = cursor;
      cursor += 1;
      results[index] = await worker(items[index], index);
    }
  });
  await Promise.all(runners);
  return results;
}

export async function POST(request: Request) {
  const ip = getClientIp(request.headers);
  const limit = Number(process.env.RATE_LIMIT_SETS || 2);
  const rate = checkRateLimit(
    `sets:${ip}`,
    Number.isFinite(limit) ? limit : 2,
    10 * 60 * 1000,
  );
  if (!rate.allowed) {
    return errorResponse(
      "Has alcanzado el límite de sets por ahora. Vuelve a intentarlo en unos minutos.",
      429,
      "rate_limited",
      { "Retry-After": String(rate.retryAfterSec) },
    );
  }

  const body = await readJsonBody(request);
  if (!body.ok) {
    return errorResponse("El cuerpo de la petición debe ser JSON válido.", 400, "invalid_json");
  }
  const parsed = setGenerateSchema.safeParse(body.value);
  if (!parsed.success) {
    return errorResponse(firstIssueMessage(parsed.error), 422, "validation_error");
  }

  const provider = getImageProvider();
  if (!provider.configured) {
    return errorResponse(
      `El proveedor de imágenes (${provider.label}) no está configurado en el servidor.`,
      503,
      "provider_not_configured",
    );
  }

  const { theme, setName, style, frame } = parsed.data;
  const cleanTheme = cleanText(theme);
  const cleanSetName = cleanText(setName);
  const briefs = buildSetBriefs({ theme: cleanTheme, setName: cleanSetName, style, frame });
  const prefix = setCodePrefix(cleanSetName);
  const setId = randomUUID();
  const portrait = frame === "special-art" || frame === "gold-secret";
  const width = portrait ? 832 : 1152;
  const height = portrait ? 1152 : 768;

  try {
    const generated = await mapWithConcurrency(briefs, 2, async (brief) => {
      const basePrompt = buildCreaturePrompt({
        name: brief.name,
        description: brief.description,
        type: brief.type,
        style: brief.style,
        frame: brief.frame,
      });
      const prompt = `${basePrompt} Part of the "${cleanSetName}" collectible card set: keep the same illustration style, lighting and frame treatment as the other cards in the series.`;
      const creature = {
        ...generateCreature(brief),
        setCode: `${prefix} ${String(brief.index + 1).padStart(3, "0")}/00${SET_SIZE}`,
      };
      const seed = stableSeed(
        setCodePrefix(cleanSetName),
        cleanSetName,
        cleanTheme,
        brief.name,
        brief.type,
        String(Date.now()),
      );
      const result = await provider.generate({
        prompt,
        width,
        height,
        seed,
        meta: { name: brief.name, type: brief.type, style: brief.style, frame: brief.frame },
      });
      return { brief, prompt, creature, result };
    });

    const viewer = await getViewer();
    const actor = resolveActor(request, viewer);
    const store = getStore();
    const creations: CreationView[] = [];
    const editTokens: Record<string, string> = {};

    for (const item of generated) {
      const editToken = createEditToken();
      const saved = await store.saveCreation({
        ownerId: actor.actorId,
        ownerName: actor.actorName,
        source: "set",
        name: item.brief.name,
        type: item.brief.type,
        style: item.brief.style,
        frame: item.brief.frame,
        description: item.brief.description,
        prompt: item.prompt,
        creature: item.creature,
        provider: item.result.provider,
        model: item.result.model,
        latencyMs: item.result.latencyMs,
        imageMime: item.result.mime,
        image: { data: item.result.data, mime: item.result.mime },
        reference: null,
        set: { id: setId, name: cleanSetName, index: item.brief.index, size: SET_SIZE },
        editTokenHash: hashEditToken(editToken),
      });
      editTokens[saved.id] = editToken;
      const imageDataUrl = `data:${item.result.mime};base64,${item.result.data.toString("base64")}`;
      creations.push(toCreationView(saved, { imageDataUrl }));
    }

    return applyActorCookie(
      jsonResponse({ set: { id: setId, name: cleanSetName, size: SET_SIZE }, creations, editTokens }, 201),
      actor,
    );
  } catch (error) {
    if (error instanceof ImageProviderError) {
      return errorResponse(error.message, error.status, error.code);
    }
    console.error("[sets/generate] unexpected error", error);
    return errorResponse(
      "No se pudo forjar el set. Inténtalo de nuevo en unos segundos.",
      500,
      "set_generation_failed",
    );
  }
}
