import { createDemoProvider } from "./demo";
import { ImageProviderError, type ImageProvider, type ImageRequest, type ImageResult } from "./types";

/** Proveedores con cupo diario gratuito que pueden caer a demo si se agota. */
const QUOTA_FALLBACK_PROVIDERS = new Set<ImageProvider["id"]>(["cloudflare"]);

/**
 * Si un proveedor con cupo gratuito (Cloudflare Workers AI) responde 429
 * (cuota diaria agotada), genera la ilustración con el proveedor demo
 * (SVG procedural) para que la app siga funcionando ese día.
 * Otros errores (rechazo de contenido, red, etc.) se propagan intactos.
 */
export function withQuotaFallback(provider: ImageProvider): ImageProvider {
  if (!QUOTA_FALLBACK_PROVIDERS.has(provider.id)) return provider;

  const demo = createDemoProvider();
  return {
    ...provider,
    async generate(request: ImageRequest): Promise<ImageResult> {
      try {
        return await provider.generate(request);
      } catch (error) {
        if (error instanceof ImageProviderError && error.status === 429) {
          return demo.generate(request);
        }
        throw error;
      }
    },
  };
}
