import {
  ImageProviderError,
  assertImagePayload,
  type ImageProvider,
  type ImageRequest,
  type ImageResult,
} from "./types";

interface GeminiPart {
  text?: string;
  inlineData?: { mimeType?: string; data?: string };
  inline_data?: { mime_type?: string; data?: string };
}

interface GeminiResponse {
  candidates?: Array<{
    content?: { parts?: GeminiPart[] };
    finishReason?: string;
  }>;
  promptFeedback?: { blockReason?: string };
  error?: { message?: string; status?: string };
}

const GEMINI_BASE = () =>
  (process.env.GEMINI_API_BASE || "https://generativelanguage.googleapis.com/v1beta").replace(
    /\/$/,
    "",
  );

function geminiKey(): string | undefined {
  return process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
}

/**
 * Adaptador para los modelos de imagen de Gemini (familia Nano Banana):
 * - gemini-3-pro-image → Nano Banana Pro (por defecto, máxima calidad)
 * - gemini-3.1-flash-image → Nano Banana 2 (más rápido y económico)
 * - gemini-nano-banana-2.1 → Nano Banana 2.1
 * Configurable con NANO_BANANA_MODEL / NANO_BANANA_SIZE.
 */
/**
 * Los modelos de imagen de Gemini aceptan un conjunto discreto de proporciones.
 * Elegimos la más cercana a las dimensiones pedidas por el generador.
 */
export function nearestGeminiAspectRatio(width: number, height: number): string {
  const ratio = width / height;
  const options: Array<[string, number]> = [
    ["1:1", 1],
    ["5:4", 1.25],
    ["4:3", 1.333],
    ["3:2", 1.5],
    ["16:9", 1.777],
    ["21:9", 2.333],
    ["4:5", 0.8],
    ["3:4", 0.75],
    ["2:3", 0.667],
    ["9:16", 0.5625],
  ];
  let best = options[0];
  for (const option of options) {
    if (Math.abs(option[1] - ratio) < Math.abs(best[1] - ratio)) best = option;
  }
  return best[0];
}

export function createNanoBananaProvider(apiKey = geminiKey()): ImageProvider {
  const model = process.env.NANO_BANANA_MODEL || "gemini-3-pro-image";
  const imageSize = process.env.NANO_BANANA_SIZE || "1K";

  return {
    id: "nano-banana",
    label: "Nano Banana",
    model,
    configured: Boolean(apiKey),
    supportsReference: true,
    async generate(request: ImageRequest): Promise<ImageResult> {
      if (!apiKey) {
        throw new ImageProviderError(
          "GEMINI_API_KEY no está configurada en el servidor.",
          503,
          "provider_not_configured",
        );
      }
      const startedAt = Date.now();
      let response: Response;
      try {
        response = await fetch(
          `${GEMINI_BASE()}/models/${encodeURIComponent(model)}:generateContent`,
          {
            method: "POST",
            headers: {
              "content-type": "application/json",
              "x-goog-api-key": apiKey,
            },
            body: JSON.stringify({
              contents: [
                {
                  role: "user",
                  parts: [
                    ...(request.reference
                      ? [
                          {
                            inline_data: {
                              mime_type: request.reference.mime,
                              data: request.reference.data.toString("base64"),
                            },
                          },
                        ]
                      : []),
                    { text: request.prompt },
                  ],
                },
              ],
              generationConfig: {
                responseModalities: ["IMAGE"],
                imageConfig: {
                  aspectRatio: nearestGeminiAspectRatio(request.width, request.height),
                  imageSize,
                },
              },
            }),
            signal: AbortSignal.timeout(55_000),
            cache: "no-store",
          },
        );
      } catch {
        throw new ImageProviderError(
          "No se pudo contactar con Nano Banana. Inténtalo de nuevo.",
          502,
          "provider_unreachable",
        );
      }

      if (!response.ok) {
        const raw = await response.text().catch(() => "");
        let detail = raw.slice(0, 140);
        try {
          const parsed = JSON.parse(raw) as GeminiResponse;
          if (parsed.error?.message) detail = parsed.error.message.slice(0, 200);
        } catch {
          /* respuesta no JSON */
        }
        throw new ImageProviderError(
          `Nano Banana respondió con error ${response.status}${detail ? `: ${detail}` : ""}`,
          response.status === 429 ? 429 : 502,
          "provider_http_error",
        );
      }

      const payload = (await response.json()) as GeminiResponse;
      if (payload.promptFeedback?.blockReason) {
        throw new ImageProviderError(
          "Nano Banana bloqueó la descripción por política de contenido.",
          422,
          "provider_rejected",
        );
      }
      const parts = payload.candidates?.[0]?.content?.parts ?? [];
      for (const part of parts) {
        const base64 = part.inlineData?.data ?? part.inline_data?.data;
        if (base64) {
          const data = Buffer.from(base64, "base64");
          const mime =
            part.inlineData?.mimeType ?? part.inline_data?.mime_type ?? "image/png";
          assertImagePayload(data, mime);
          return {
            data,
            mime,
            provider: "nano-banana",
            model,
            latencyMs: Date.now() - startedAt,
          };
        }
      }
      throw new ImageProviderError(
        "Nano Banana no devolvió ninguna imagen. Prueba a reformular la descripción.",
        422,
        "provider_no_image",
      );
    },
  };
}
