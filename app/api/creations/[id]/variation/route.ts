import {
  creationIdSchema,
  firstIssueMessage,
  variationRequestSchema,
} from "@/lib/validation";
import { stableSeed } from "@/lib/prompt";
import { generateCreature } from "@/lib/creature";
import { getImageProvider, ImageProviderError } from "@/lib/server/image";
import { getStore } from "@/lib/server/store";
import { getViewer } from "@/lib/server/session";
import { checkRateLimit, getClientIp } from "@/lib/server/rate-limit";
import { errorResponse, jsonResponse, readJsonBody } from "@/lib/server/http";
import { toCreationView } from "@/lib/server/view";
import { canManageCreation, readEditToken } from "@/lib/server/edit-token";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const parsedId = creationIdSchema.safeParse(id);
  if (!parsedId.success) {
    return errorResponse("Identificador no válido.", 400, "invalid_id");
  }

  const ip = getClientIp(request.headers);
  const limit = Number(process.env.RATE_LIMIT_VARIATION || 12);
  const rate = checkRateLimit(
    `variation:${ip}`,
    Number.isFinite(limit) ? limit : 12,
    10 * 60 * 1000,
  );
  if (!rate.allowed) {
    return errorResponse(
      "Demasiadas variaciones seguidas. Espera unos minutos antes de reintentar.",
      429,
      "rate_limited",
      { "Retry-After": String(rate.retryAfterSec) },
    );
  }

  const body = await readJsonBody(request);
  if (!body.ok) {
    return errorResponse("El cuerpo de la petición debe ser JSON válido.", 400, "invalid_json");
  }
  const parsed = variationRequestSchema.safeParse(body.value);
  if (!parsed.success) {
    return errorResponse(firstIssueMessage(parsed.error), 422, "validation_error");
  }

  try {
    const viewer = await getViewer();
    const store = getStore();
    const creation = await store.getCreation(parsedId.data, viewer?.id ?? null);
    if (!creation) {
      return errorResponse("Esa criatura no existe o ha caducado.", 404, "not_found");
    }
    const token = readEditToken(request);
    if (!canManageCreation(creation, viewer?.id, token)) {
      return errorResponse(
        "Solo quien forjó esta carta puede pedir variaciones.",
        403,
        "forbidden",
      );
    }

    const nextSalt = creation.variationSalt + 1;

    if (parsed.data.kind === "sheet") {
      const creature = generateCreature({
        name: creation.name,
        description: creation.description,
        type: creation.type,
        style: creation.style,
        frame: creation.frame,
        salt: nextSalt,
      });
      const updated = await store.updateCreation(
        creation.id,
        { creature, variationSalt: nextSalt },
        viewer?.id ?? null,
      );
      if (!updated) return errorResponse("Esa criatura no existe.", 404, "not_found");
      return jsonResponse({ creation: toCreationView(updated) });
    }

    const provider = getImageProvider(process.env, {
      hasReference: Boolean(creation.reference),
    });
    if (!provider.configured) {
      return errorResponse(
        `El proveedor de imágenes (${provider.label}) no está configurado en el servidor.`,
        503,
        "provider_not_configured",
      );
    }

    const variationPrompt = `${creation.prompt} Create a fresh alternative illustration for this same creature: new pose, new composition and new lighting while keeping its identity and the same art style. Variation ${nextSalt}.`;
    const seed = stableSeed(
      creation.id,
      creation.prompt,
      String(nextSalt),
      String(Date.now()),
    );
    const portrait = creation.frame === "special-art" || creation.frame === "gold-secret";
    const width = portrait ? 832 : 1152;
    const height = portrait ? 1152 : 768;
    const palette = creation.reference?.palette ?? [];

    const result = await provider.generate({
      prompt: variationPrompt,
      width,
      height,
      seed,
      meta: {
        name: creation.name,
        type: creation.type,
        style: creation.style,
        frame: creation.frame,
      },
      ...(palette.length ? { palette } : {}),
    });

    const updated = await store.updateCreation(
      creation.id,
      {
        image: { data: result.data, mime: result.mime },
        provider: result.provider,
        model: result.model,
        latencyMs: result.latencyMs,
        variationSalt: nextSalt,
      },
      viewer?.id ?? null,
    );
    if (!updated) return errorResponse("Esa criatura no existe.", 404, "not_found");
    const imageDataUrl = `data:${result.mime};base64,${result.data.toString("base64")}`;
    return jsonResponse({ creation: toCreationView(updated, { imageDataUrl }) });
  } catch (error) {
    if (error instanceof ImageProviderError) {
      return errorResponse(error.message, error.status, error.code);
    }
    console.error("[creations/:id/variation] error", error);
    return errorResponse("No se pudo generar la variación.", 500, "variation_failed");
  }
}
