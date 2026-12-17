import "server-only";
import { createDemoProvider } from "./demo";
import { createFlux2Provider } from "./flux2";
import { createNanoBananaProvider } from "./nano-banana";
import { resolveProviderForRequest, resolveProviderId, type ProviderEnv } from "./select";
import type { ImageProvider } from "./types";

export function getImageProvider(
  env: ProviderEnv = process.env,
  options: { hasReference?: boolean } = {},
): ImageProvider {
  switch (options.hasReference ? resolveProviderForRequest(env, options) : resolveProviderId(env)) {
    case "flux2":
      return createFlux2Provider(env.BFL_API_KEY);
    case "nano-banana":
      return createNanoBananaProvider(env.GEMINI_API_KEY || env.GOOGLE_API_KEY);
    default:
      return createDemoProvider();
  }
}

export { resolveProviderForRequest, resolveProviderId } from "./select";
export { ImageProviderError } from "./types";
export type { ImageProvider, ImageRequest, ImageResult } from "./types";
