export type ProviderId = "flux2" | "nano-banana" | "cloudflare" | "demo";

/**
 * Orden de preferencia cuando no se fuerza IMAGE_PROVIDER:
 * FLUX.2 (BFL_API_KEY) → Nano Banana (GEMINI_API_KEY / GOOGLE_API_KEY) →
 * Cloudflare Workers AI (CLOUDFLARE_ACCOUNT_ID + CLOUDFLARE_API_TOKEN) → demo.
 */
export type ProviderEnv = Record<string, string | undefined>;

/**
 * Si hay foto de referencia y existe clave de Gemini (y no se forzó proveedor),
 * se prefiere Nano Banana porque acepta la imagen como entrada.
 */
export function resolveProviderForRequest(
  env: ProviderEnv = process.env,
  options: { hasReference?: boolean } = {},
): ProviderId {
  const forced = (env.IMAGE_PROVIDER || "").trim().toLowerCase();
  if (!forced && options.hasReference && (env.GEMINI_API_KEY || env.GOOGLE_API_KEY)) {
    return "nano-banana";
  }
  return resolveProviderId(env);
}

export function resolveProviderId(env: ProviderEnv = process.env): ProviderId {
  const forced = (env.IMAGE_PROVIDER || "").trim().toLowerCase();
  if (forced === "flux2" || forced === "bfl" || forced === "flux-2") return "flux2";
  if (forced === "nano-banana" || forced === "nanobanana" || forced === "gemini") {
    return "nano-banana";
  }
  if (
    forced === "cloudflare" ||
    forced === "workers-ai" ||
    forced === "workersai" ||
    forced === "cf"
  ) {
    return "cloudflare";
  }
  if (forced === "demo" || forced === "mock") return "demo";
  if (env.BFL_API_KEY) return "flux2";
  if (env.GEMINI_API_KEY || env.GOOGLE_API_KEY) return "nano-banana";
  if (env.CLOUDFLARE_ACCOUNT_ID && env.CLOUDFLARE_API_TOKEN) return "cloudflare";
  return "demo";
}
