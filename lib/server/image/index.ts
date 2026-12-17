import "server-only";
import { createCloudflareProvider } from "./cloudflare";
import { createDemoProvider } from "./demo";
import { withQuotaFallback } from "./fallback";
import { createFlux2Provider } from "./flux2";
import { createNanoBananaProvider } from "./nano-banana";
import { resolveProviderForRequest, resolveProviderId, type ProviderEnv } from "./select";
import type { ImageProvider } from "./types";

export function getImageProvider(
  env: ProviderEnv = process.env,
  options: { hasReference?: boolean } = {},
): ImageProvider {
  let provider: ImageProvider;
  switch (options.hasReference ? resolveProviderForRequest(env, options) : resolveProviderId(env)) {
    case "flux2":
      provider = createFlux2Provider(env.BFL_API_KEY);
      break;
    case "nano-banana":
      provider = createNanoBananaProvider(env.GEMINI_API_KEY || env.GOOGLE_API_KEY);
      break;
    case "cloudflare":
      provider = createCloudflareProvider(env.CLOUDFLARE_ACCOUNT_ID, env.CLOUDFLARE_API_TOKEN);
      break;
    default:
      provider = createDemoProvider();
  }
  return withQuotaFallback(provider);
}

export { resolveProviderForRequest, resolveProviderId } from "./select";
export { ImageProviderError } from "./types";
export type { ImageProvider, ImageRequest, ImageResult } from "./types";
