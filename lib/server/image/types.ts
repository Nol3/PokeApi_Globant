import type { CardFrame, CreatureStyle, PokemonType } from "../../shared/pokemon";

export interface ImageRequestMeta {
  name: string;
  type: PokemonType;
  style: CreatureStyle;
  frame: CardFrame;
}

export interface ImageRequest {
  prompt: string;
  width: number;
  height: number;
  seed: number;
  meta?: ImageRequestMeta;
  /** Foto de referencia opcional (solo se envía a proveedores que la soportan). */
  reference?: { data: Buffer; mime: string };
  /** Paleta dominante extraída de la foto (para proveedores/fallbacks que la usan). */
  palette?: string[];
}

export interface ImageResult {
  data: Buffer;
  mime: string;
  provider: string;
  model: string;
  latencyMs: number;
}

export interface ImageProvider {
  readonly id: "flux2" | "nano-banana" | "cloudflare" | "demo";
  readonly label: string;
  readonly model: string;
  readonly configured: boolean;
  /** true si el proveedor puede recibir la foto de referencia como imagen de entrada. */
  readonly supportsReference?: boolean;
  generate(request: ImageRequest): Promise<ImageResult>;
}

export class ImageProviderError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(message: string, status = 502, code = "provider_error") {
    super(message);
    this.name = "ImageProviderError";
    this.status = status;
    this.code = code;
  }
}

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function assertImagePayload(data: Buffer, mime: string): void {
  if (!data || data.length < 512 || !mime.startsWith("image/")) {
    throw new ImageProviderError(
      "El proveedor devolvió una imagen vacía o no válida.",
      502,
      "provider_invalid_image",
    );
  }
}
