import { NextResponse } from "next/server";
import { generateRequestSchema, firstIssueMessage, cleanText } from "@/lib/validation";
import { buildCreaturePrompt, stableSeed } from "@/lib/prompt";
import { generateCreature } from "@/lib/creature";
import { getImageProvider, ImageProviderError } from "@/lib/server/image";
import { getStore } from "@/lib/server/store";
import { getViewer } from "@/lib/server/session";
import { checkRateLimit, getClientIp } from "@/lib/server/rate-limit";
import { errorResponse, jsonResponse, readJsonBody } from "@/lib/server/http";
import { toCreationView } from "@/lib/server/view";

export const runtime = "nodejs";
export const maxDuration = 60;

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

  const input = { ...parsed.data, description: cleanText(parsed.data.description) };
  const provider = getImageProvider();
  if (!provider.configured) {
    return errorResponse(
      `El proveedor de imágenes (${provider.label}) no está configurado en el servidor. Añade su API key o activa IMAGE_PROVIDER=demo.`,
      503,
      "provider_not_configured",
    );
  }

  const viewer = await getViewer();
  const prompt = buildCreaturePrompt(input);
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
    });

    const store = getStore();
    const saved = await store.saveCreation({
      ownerId: viewer?.id ?? null,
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
    });

    const imageDataUrl = `data:${result.mime};base64,${result.data.toString("base64")}`;
    return jsonResponse({ creation: toCreationView(saved, { imageDataUrl }) }, 201);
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
