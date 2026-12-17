import {
  ImageProviderError,
  assertImagePayload,
  type ImageProvider,
  type ImageRequest,
  type ImageResult,
} from "./types";

interface CloudflareError {
  code?: number;
  message?: string;
}

interface CloudflareRunResponse {
  success?: boolean;
  errors?: CloudflareError[];
  messages?: Array<{ code?: number; message?: string }>;
  result?: {
    image?: string;
    images?: string[];
  };
}

function cloudflareBaseUrl(): string {
  return (process.env.CLOUDFLARE_API_BASE || "https://api.cloudflare.com/client/v4").replace(/\/$/, "");
}

/** Mantiene el `@` inicial del id del modelo (`@cf/black-forest-labs/flux-1-schnell`). */
function encodeModelPath(model: string): string {
  return model
    .split("/")
    .map((part) => encodeURIComponent(part))
    .join("/")
    .replace(/^%40/, "@");
}

function clampSteps(value: number): number {
  if (!Number.isFinite(value)) return 4;
  return Math.min(8, Math.max(1, Math.trunc(value)));
}

/**
 * Adaptador para Cloudflare Workers AI (plan gratuito: 10 000 neuronas/día).
 * REST síncrono: POST /accounts/{accountId}/ai/run/{modelo} → base64 JPEG.
 * Solo acepta `prompt` y `steps` (rechaza `seed` u otras propiedades).
 * Por defecto usa FLUX.1 [schnell]; se puede cambiar con CLOUDFLARE_MODEL.
 * No acepta foto de referencia como entrada (como FLUX.2, se usa su paleta).
 */
export function createCloudflareProvider(
  accountId = process.env.CLOUDFLARE_ACCOUNT_ID,
  apiToken = process.env.CLOUDFLARE_API_TOKEN,
): ImageProvider {
  const model = process.env.CLOUDFLARE_MODEL || "@cf/black-forest-labs/flux-1-schnell";
  const steps = clampSteps(Number(process.env.CLOUDFLARE_STEPS || 4));
  const configured = Boolean(accountId && apiToken);

  return {
    id: "cloudflare",
    label: "Cloudflare Workers AI",
    model,
    configured,
    async generate(request: ImageRequest): Promise<ImageResult> {
      if (!configured || !accountId || !apiToken) {
        throw new ImageProviderError(
          "CLOUDFLARE_ACCOUNT_ID y CLOUDFLARE_API_TOKEN no están configuradas en el servidor.",
          503,
          "provider_not_configured",
        );
      }

      const startedAt = Date.now();
      const prompt = request.prompt.trim().slice(0, 2048);

      let response: Response;
      try {
        response = await fetch(
          `${cloudflareBaseUrl()}/accounts/${encodeURIComponent(accountId)}/ai/run/${encodeModelPath(model)}`,
          {
            method: "POST",
            headers: {
              accept: "application/json",
              "content-type": "application/json",
              authorization: `Bearer ${apiToken}`,
            },
            body: JSON.stringify({ prompt, steps }),
            signal: AbortSignal.timeout(55_000),
            cache: "no-store",
          },
        );
      } catch {
        throw new ImageProviderError(
          "No se pudo contactar con Cloudflare Workers AI. Inténtalo de nuevo.",
          502,
          "provider_unreachable",
        );
      }

      if (!response.ok) {
        const raw = await response.text().catch(() => "");
        let detail = raw.slice(0, 140);
        try {
          const parsed = JSON.parse(raw) as CloudflareRunResponse;
          if (parsed.errors?.[0]?.message) detail = parsed.errors[0].message.slice(0, 180);
        } catch {
          /* respuesta no JSON */
        }
        const rejected = response.status === 400;
        throw new ImageProviderError(
          `Cloudflare Workers AI respondió con error ${response.status}${detail ? `: ${detail}` : ""}`,
          response.status === 429 ? 429 : rejected ? 422 : 502,
          rejected ? "provider_rejected" : "provider_http_error",
        );
      }

      const contentType = response.headers.get("content-type")?.split(";")[0]?.trim() || "";
      if (contentType.startsWith("image/")) {
        const data = Buffer.from(await response.arrayBuffer());
        assertImagePayload(data, contentType);
        return {
          data,
          mime: contentType,
          provider: "cloudflare",
          model,
          latencyMs: Date.now() - startedAt,
        };
      }

      let payload: CloudflareRunResponse;
      try {
        payload = (await response.json()) as CloudflareRunResponse;
      } catch {
        throw new ImageProviderError(
          "Cloudflare Workers AI devolvió una respuesta que no se pudo leer.",
          502,
          "provider_bad_response",
        );
      }

      if (payload.success === false || (payload.errors?.length ?? 0) > 0) {
        const detail =
          payload.errors
            ?.map((error) => error.message)
            .filter(Boolean)
            .join("; ") || "error desconocido";
        throw new ImageProviderError(
          `Cloudflare Workers AI rechazó la generación: ${detail.slice(0, 180)}`,
          422,
          "provider_rejected",
        );
      }

      const base64 = payload.result?.image ?? payload.result?.images?.[0];
      if (!base64) {
        throw new ImageProviderError(
          "Cloudflare Workers AI no devolvió ninguna imagen. Prueba a reformular la descripción.",
          422,
          "provider_no_image",
        );
      }

      const data = Buffer.from(base64, "base64");
      const mime = "image/jpeg";
      assertImagePayload(data, mime);

      return {
        data,
        mime,
        provider: "cloudflare",
        model,
        latencyMs: Date.now() - startedAt,
      };
    },
  };
}
