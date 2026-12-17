import { NextResponse } from "next/server";
import { generateRequestSchema, firstIssueMessage, cleanText } from "@/lib/validation";
import { buildCreaturePrompt, stableSeed } from "@/lib/prompt";
import { generateCreature } from "@/lib/creature";
import { getImageProvider, ImageProviderError } from "@/lib/server/image";
import { getStore } from "@/lib/server/store";
import { getViewer } from "@/lib/server/session";
import { applyActorCookie, resolveActor } from "@/lib/server/actor";
import { checkRateLimit, getClientIp } from "@/lib/server/rate-limit";
import { errorResponse, jsonResponse, readJsonBody } from "@/lib/server/http";
import { toCreationView } from "@/lib/server/view";
import { createEditToken, hashEditToken } from "@/lib/server/edit-token";
import type { ReferenceMeta } from "@/lib/shared/types";

export const runtime = "nodejs";
export const maxDuration = 60;

const REFERENCE_DATA_URL = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/]+=*)$/;

function decodeReference(dataUrl: string): { data: Buffer; mime: string } | null {
  const match = REFERENCE_DATA_URL.exec(dataUrl);
  if (!match) return null;
  const data = Buffer.from(match[2], "base64");
  if (data.length < 64 || data.length > 2_500_000) return null;
  return { data, mime: match[1] };
}

export async function POST(request: Request) {
  const ip = getClientIp(request.headers);
  const limit = Number(process.env.RATE_LIMIT_GENERATE || 8);
  const rate = checkRateLimit(`generate:${ip}`, Number.isFinite(limit) ? limit : 8, 10 * 60 * 1000);
  if (!rate.allowed) {
    return errorResponse(
      "Has alcanzado el límite de criaturas por ahora. Vuelve a intentarlo en unos minutos.",
      429,
      "rate_limited",
      { "Retry-After": String(rate.retryAfterSec) },
    );
  }

  const body = await readJsonBody(request);
  if (!body.ok) {
    return errorResponse("El cuerpo de la petición debe ser JSON válido.", 400, "invalid_json");
  }

  const parsed = generateRequestSchema.safeParse(body.value);
  if (!parsed.success) {
    return errorResponse(firstIssueMessage(parsed.error), 422, "validation_error");
  }

  let referenceImage: { data: Buffer; mime: string } | null = null;
  if (parsed.data.reference) {
    referenceImage = decodeReference(parsed.data.reference.dataUrl);
    if (!referenceImage) {
      return errorResponse(
        "La foto de referencia no es válida o supera el tamaño permitido (máx. 2,5 MB).",
        422,
        "invalid_reference",
      );
    }
  }

  const cleanedDescription = cleanText(parsed.data.description);
  const description = referenceImage
    ? cleanedDescription || "Criatura original forjada a partir de una foto de referencia."
    : cleanedDescription;
  const input = {
    name: parsed.data.name,
    description,
    type: parsed.data.type,
    style: parsed.data.style,
    frame: parsed.data.frame,
  };
  const palette = (parsed.data.reference?.palette ?? [])
    .filter((color) => /^#[0-9a-fA-F]{6}$/.test(color))
    .slice(0, 5);

  const provider = getImageProvider(process.env, { hasReference: Boolean(referenceImage) });
  if (!provider.configured) {
    return errorResponse(
      `El proveedor de imágenes (${provider.label}) no está configurado en el servidor. Añade su API key o activa IMAGE_PROVIDER=demo.`,
      503,
      "provider_not_configured",
    );
  }

  const viewer = await getViewer();
  const actor = resolveActor(request, viewer);
  const prompt = buildCreaturePrompt(input, {
    hasReference: Boolean(referenceImage),
    palette,
  });
  const creature = generateCreature(input);
  const seed = stableSeed(
    input.name.toLowerCase(),
    input.description,
    input.type,
    input.style,
    input.frame,
    String(Date.now()),
  );

  const portrait = input.frame === "special-art" || input.frame === "gold-secret";
  // Los acabados a sangre lucen mejor con arte vertical; los marcos clásicos, con arte 3:2.
  const width = portrait ? 832 : 1152;
  const height = portrait ? 1152 : 768;
  const sendReference = Boolean(referenceImage && provider.supportsReference);
  const referenceMeta: ReferenceMeta | null = referenceImage
    ? {
        palette,
        typeHint: parsed.data.reference?.typeHint ?? null,
        usedByProvider: sendReference ? "image" : "palette",
      }
    : null;

  try {
    const result = await provider.generate({
      prompt,
      width,
      height,
      seed,
      meta: {
        name: input.name,
        type: input.type,
        style: input.style,
        frame: input.frame,
      },
      ...(sendReference && referenceImage ? { reference: referenceImage } : {}),
      ...(palette.length ? { palette } : {}),
    });

    const editToken = createEditToken();
    const store = getStore();
    const saved = await store.saveCreation({
      ownerId: actor.actorId,
      ownerName: actor.actorName,
      source: "studio",
      name: input.name,
      type: input.type,
      style: input.style,
      frame: input.frame,
      description: input.description,
      prompt,
      creature,
      provider: result.provider,
      model: result.model,
      latencyMs: result.latencyMs,
      imageMime: result.mime,
      image: { data: result.data, mime: result.mime },
      reference: referenceMeta,
      set: null,
      editTokenHash: hashEditToken(editToken),
    });

    const imageDataUrl = `data:${result.mime};base64,${result.data.toString("base64")}`;
    return applyActorCookie(
      jsonResponse({ creation: toCreationView(saved, { imageDataUrl }), editToken }, 201),
      actor,
    );
  } catch (error) {
    if (error instanceof ImageProviderError) {
      return errorResponse(error.message, error.status, error.code);
    }
    console.error("[generate] unexpected error", error);
    return errorResponse(
      "No se pudo forjar la criatura. Inténtalo de nuevo en unos segundos.",
      500,
      "generation_failed",
    );
  }
}

export function GET() {
  return NextResponse.json(
    { error: "Método no permitido. Usa POST para generar una criatura." },
    { status: 405, headers: { Allow: "POST" } },
  );
}
