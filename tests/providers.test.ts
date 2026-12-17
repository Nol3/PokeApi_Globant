import { afterEach, describe, expect, it, vi } from "vitest";
import { createDemoProvider } from "@/lib/server/image/demo";
import { createFlux2Provider } from "@/lib/server/image/flux2";
import {
  createNanoBananaProvider,
  nearestGeminiAspectRatio,
} from "@/lib/server/image/nano-banana";
import { resolveProviderForRequest, resolveProviderId } from "@/lib/server/image/select";
import { ImageProviderError } from "@/lib/server/image/types";

const meta = {
  name: "Pyrofel",
  type: "fire" as const,
  style: "fierce" as const,
  frame: "illustration-rare" as const,
};

describe("resolveProviderId", () => {
  it("prioriza FLUX.2 y luego Nano Banana; sin claves usa demo", () => {
    expect(resolveProviderId({})).toBe("demo");
    expect(resolveProviderId({ BFL_API_KEY: "k" })).toBe("flux2");
    expect(resolveProviderId({ GEMINI_API_KEY: "k" })).toBe("nano-banana");
    expect(
      resolveProviderId({ BFL_API_KEY: "a", GEMINI_API_KEY: "b" }),
    ).toBe("flux2");
  });

  it("respeta IMAGE_PROVIDER explícito", () => {
    expect(
      resolveProviderId({ IMAGE_PROVIDER: "demo", BFL_API_KEY: "k" }),
    ).toBe("demo");
    expect(
      resolveProviderId({ IMAGE_PROVIDER: "nano-banana", BFL_API_KEY: "k" }),
    ).toBe("nano-banana");
    expect(resolveProviderId({ IMAGE_PROVIDER: "gemini" })).toBe(
      "nano-banana",
    );
  });
});

describe("demo provider", () => {
  it("genera un SVG determinista y válido", async () => {
    const provider = createDemoProvider();
    expect(provider.configured).toBe(true);
    const request = { prompt: "x", width: 1024, height: 1024, seed: 42, meta };
    const first = await provider.generate(request);
    const second = await provider.generate(request);
    expect(first.mime).toBe("image/svg+xml");
    expect(first.provider).toBe("demo");
    const svg = first.data.toString("utf8");
    expect(svg.startsWith("<svg")).toBe(true);
    expect(svg).toContain("</svg>");
    expect(svg).toBe(second.data.toString("utf8"));
    expect(svg).not.toContain("<script");
  });

  it("cambia la ilustración según el tipo", async () => {
    const provider = createDemoProvider();
    const fire = await provider.generate({ prompt: "x", width: 1024, height: 1024, seed: 1, meta });
    const water = await provider.generate({
      prompt: "x",
      width: 1024,
      height: 1024,
      seed: 1,
      meta: { ...meta, type: "water" },
    });
    expect(fire.data.toString()).not.toBe(water.data.toString());
  });
});

describe("proveedores sin clave", () => {
  it("Nano Banana lanza error 503 si falta la API key", async () => {
    const provider = createNanoBananaProvider(undefined);
    expect(provider.configured).toBe(false);
    await expect(
      provider.generate({ prompt: "x", width: 1024, height: 1024, seed: 1 }),
    ).rejects.toMatchObject({ status: 503, code: "provider_not_configured" });
  });

  it("FLUX.2 lanza error 503 si falta la API key", async () => {
    const provider = createFlux2Provider(undefined);
    expect(provider.configured).toBe(false);
    await expect(
      provider.generate({ prompt: "x", width: 1024, height: 1024, seed: 1 }),
    ).rejects.toBeInstanceOf(ImageProviderError);
  });
});

describe("nearestGeminiAspectRatio", () => {
  it("elige la proporción más cercana", () => {
    expect(nearestGeminiAspectRatio(1024, 1024)).toBe("1:1");
    expect(nearestGeminiAspectRatio(1152, 768)).toBe("3:2");
    expect(nearestGeminiAspectRatio(832, 1152)).toBe("3:4");
  });
});

describe("FLUX.2 adapter (fetch simulado)", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("envía el prompt, hace polling y descarga la imagen", async () => {
    const calls: string[] = [];
    const jpeg = Buffer.alloc(2048, 0xff);
    const fetchMock = vi.fn(async (url: string | URL, init?: RequestInit) => {
      const target = String(url);
      calls.push(target);
      if (target.endsWith("/v1/flux-2-pro")) {
        const body = JSON.parse(String(init?.body)) as { prompt: string; width: number };
        expect(body.prompt).toBe("un zorro de fuego");
        expect(body.width).toBe(1024);
        return new Response(
          JSON.stringify({ id: "job1", polling_url: "https://api.bfl.ai/v1/get_result?id=job1" }),
          { status: 200, headers: { "content-type": "application/json" } },
        );
      }
      if (target.includes("get_result")) {
        return new Response(
          JSON.stringify({ status: "Ready", result: { sample: "https://delivery.bfl.ai/sample.jpg" } }),
          { status: 200, headers: { "content-type": "application/json" } },
        );
      }
      return new Response(jpeg, { status: 200, headers: { "content-type": "image/jpeg" } });
    });
    vi.stubGlobal("fetch", fetchMock);

    const provider = createFlux2Provider("test-key");
    const result = await provider.generate({
      prompt: "un zorro de fuego",
      width: 1024,
      height: 1024,
      seed: 7,
    });
    expect(result.mime).toBe("image/jpeg");
    expect(result.provider).toBe("flux2");
    expect(result.data.length).toBe(2048);
    expect(calls.some((url) => url.includes("api.bfl.ai/v1/flux-2-pro"))).toBe(true);
    expect(calls.some((url) => url.includes("delivery.bfl.ai"))).toBe(true);
  });

  it("propaga el rechazo de contenido como error 422", async () => {
    vi.useFakeTimers();
    const fetchMock = vi.fn(async (url: string | URL) => {
      const target = String(url);
      if (target.endsWith("/v1/flux-2-pro")) {
        return new Response(
          JSON.stringify({ polling_url: "https://api.bfl.ai/v1/get_result?id=job2" }),
          { status: 200, headers: { "content-type": "application/json" } },
        );
      }
      return new Response(JSON.stringify({ status: "Content Moderated" }), {
        status: 200,
        headers: { "content-type": "application/json" },
      });
    });
    vi.stubGlobal("fetch", fetchMock);
    const provider = createFlux2Provider("test-key");
    const promise = provider.generate({ prompt: "x", width: 1024, height: 1024, seed: 1 });
    const assertion = expect(promise).rejects.toMatchObject({ status: 422, code: "provider_rejected" });
    await vi.advanceTimersByTimeAsync(800);
    await assertion;
    vi.useRealTimers();
  });
});


describe("proveedor con foto de referencia", () => {
  it("prefiere Nano Banana si hay foto y clave de Gemini, salvo IMAGE_PROVIDER forzado", () => {
    expect(resolveProviderForRequest({}, { hasReference: true })).toBe("demo");
    expect(resolveProviderForRequest({ GEMINI_API_KEY: "k" }, { hasReference: true })).toBe("nano-banana");
    expect(
      resolveProviderForRequest({ BFL_API_KEY: "a", GEMINI_API_KEY: "b" }, { hasReference: true }),
    ).toBe("nano-banana");
    expect(resolveProviderForRequest({ BFL_API_KEY: "a" }, { hasReference: true })).toBe("flux2");
    expect(
      resolveProviderForRequest(
        { BFL_API_KEY: "a", GEMINI_API_KEY: "b", IMAGE_PROVIDER: "flux2" },
        { hasReference: true },
      ),
    ).toBe("flux2");
    expect(resolveProviderForRequest({ BFL_API_KEY: "a", GEMINI_API_KEY: "b" })).toBe("flux2");
  });

  it("Nano Banana envía la foto como inline_data antes del prompt", async () => {
    const bodies: Array<{ contents: Array<{ parts: Array<Record<string, unknown>> }> }> = [];
    const png = Buffer.alloc(2048, 7);
    vi.stubGlobal(
      "fetch",
      vi.fn(async (_url: string | URL, init?: RequestInit) => {
        bodies.push(JSON.parse(String(init?.body)));
        return new Response(
          JSON.stringify({
            candidates: [
              {
                content: {
                  parts: [{ inlineData: { mimeType: "image/png", data: png.toString("base64") } }],
                },
              },
            ],
          }),
          { status: 200, headers: { "content-type": "application/json" } },
        );
      }),
    );
    try {
      const provider = createNanoBananaProvider("test-key");
      expect(provider.supportsReference).toBe(true);
      const reference = { data: Buffer.from("foto-de-prueba"), mime: "image/jpeg" };
      const result = await provider.generate({
        prompt: "prompt de prueba",
        width: 1152,
        height: 768,
        seed: 3,
        reference,
      });
      expect(result.provider).toBe("nano-banana");
      const parts = bodies[0].contents[0].parts;
      expect(parts[0]).toEqual({
        inline_data: { mime_type: "image/jpeg", data: reference.data.toString("base64") },
      });
      expect(parts[1]).toEqual({ text: "prompt de prueba" });
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("el proveedor demo usa la paleta de la foto para variar la ilustración", async () => {
    const provider = createDemoProvider();
    const request = { prompt: "x", width: 1024, height: 1024, seed: 42, meta };
    const plain = await provider.generate(request);
    const tinted = await provider.generate({ ...request, palette: ["#00FFAA", "#223344"] });
    expect(tinted.data.toString()).not.toBe(plain.data.toString());
    expect(tinted.data.toString()).toContain("#00FFAA");
  });
});
