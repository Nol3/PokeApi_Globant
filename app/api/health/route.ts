import { getImageProvider } from "@/lib/server/image";
import { getStore } from "@/lib/server/store";
import { jsonResponse } from "@/lib/server/http";
import type { HealthResponse } from "@/lib/shared/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const provider = getImageProvider();
  const store = getStore();
  const payload: HealthResponse = {
    ok: true,
    provider: provider.id,
    model: provider.model,
    providerConfigured: provider.configured,
    persistence: store.kind,
    persistenceDurable: store.durable,
    demoMode: provider.id === "demo",
  };
  return jsonResponse(payload);
}
