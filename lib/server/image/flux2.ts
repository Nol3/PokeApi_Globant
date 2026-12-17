import {
  ImageProviderError,
  assertImagePayload,
  sleep,
  type ImageProvider,
  type ImageRequest,
  type ImageResult,
} from "./types";

interface BflSubmitResponse {
  id?: string;
  polling_url?: string;
}

interface BflPollResponse {
  status?: string;
  result?: { sample?: string };
}

const FAILED_STATES = new Set([
  "Error",
  "Failed",
  "Request Moderated",
  "Content Moderated",
  "Task not found",
]);

function bflBaseUrl(): string {
  return (process.env.BFL_API_BASE || "https://api.bfl.ai").replace(/\/$/, "");
}

/**
 * Adaptador para FLUX.2 de Black Forest Labs.
 * Flujo asíncrono: POST /v1/{modelo} → polling_url → estado Ready → descarga
 * la imagen (las URLs firmadas de entrega caducan a los 10 minutos, por eso
 * se descarga y se sirve desde nuestro propio almacenamiento).
 */
export function createFlux2Provider(apiKey = process.env.BFL_API_KEY): ImageProvider {
  const model = process.env.BFL_MODEL || "flux-2-pro";

  return {
    id: "flux2",
    label: "FLUX.2",
    model,
    configured: Boolean(apiKey),
    async generate(request: ImageRequest): Promise<ImageResult> {
      if (!apiKey) {
        throw new ImageProviderError(
          "BFL_API_KEY no está configurada en el servidor.",
          503,
          "provider_not_configured",
        );
      }
      const startedAt = Date.now();

      let submitResponse: Response;
      try {
        submitResponse = await fetch(`${bflBaseUrl()}/v1/${encodeURIComponent(model)}`, {
          method: "POST",
          headers: {
            accept: "application/json",
            "content-type": "application/json",
            "x-key": apiKey,
          },
          body: JSON.stringify({
            prompt: request.prompt,
            width: request.width,
            height: request.height,
            seed: request.seed,
            output_format: "jpeg",
            safety_tolerance: 2,
          }),
          signal: AbortSignal.timeout(25_000),
          cache: "no-store",
        });
      } catch {
        throw new ImageProviderError(
          "No se pudo contactar con FLUX.2. Inténtalo de nuevo.",
          502,
          "provider_unreachable",
        );
      }

      if (!submitResponse.ok) {
        const detail = await submitResponse.text().catch(() => "");
        throw new ImageProviderError(
          `FLUX.2 respondió con error ${submitResponse.status}${detail ? `: ${detail.slice(0, 140)}` : ""}`,
          submitResponse.status === 429 ? 429 : 502,
          "provider_http_error",
        );
      }

      const submitted = (await submitResponse.json()) as BflSubmitResponse;
      if (!submitted.polling_url) {
        throw new ImageProviderError(
          "FLUX.2 no devolvió una URL de seguimiento.",
          502,
          "provider_bad_response",
        );
      }

      const deadline = Date.now() + 50_000;
      while (Date.now() < deadline) {
        await sleep(700);
        let pollResponse: Response;
        try {
          pollResponse = await fetch(submitted.polling_url, {
            headers: { accept: "application/json", "x-key": apiKey },
            signal: AbortSignal.timeout(15_000),
            cache: "no-store",
          });
        } catch {
          continue;
        }
        if (!pollResponse.ok) {
          if (pollResponse.status === 429) continue;
          throw new ImageProviderError(
            `FLUX.2 falló al consultar el estado (${pollResponse.status}).`,
            502,
            "provider_poll_error",
          );
        }
        const polled = (await pollResponse.json()) as BflPollResponse;
        if (polled.status === "Ready" && polled.result?.sample) {
          let imageResponse: Response;
          try {
            imageResponse = await fetch(polled.result.sample, {
              signal: AbortSignal.timeout(25_000),
              cache: "no-store",
            });
          } catch {
            throw new ImageProviderError(
              "No se pudo descargar la imagen generada por FLUX.2.",
              502,
              "provider_download_error",
            );
          }
          if (!imageResponse.ok) {
            throw new ImageProviderError(
              "FLUX.2 devolvió una imagen inaccesible.",
              502,
              "provider_download_error",
            );
          }
          const data = Buffer.from(await imageResponse.arrayBuffer());
          const mime =
            imageResponse.headers.get("content-type")?.split(";")[0]?.trim() || "image/jpeg";
          assertImagePayload(data, mime);
          return {
            data,
            mime,
            provider: "flux2",
            model,
            latencyMs: Date.now() - startedAt,
          };
        }
        if (polled.status && FAILED_STATES.has(polled.status)) {
          throw new ImageProviderError(
            "FLUX.2 rechazó la generación. Prueba a cambiar la descripción.",
            422,
            "provider_rejected",
          );
        }
      }

      throw new ImageProviderError(
        "FLUX.2 está tardando más de lo habitual. Inténtalo de nuevo.",
        504,
        "provider_timeout",
      );
    },
  };
}
