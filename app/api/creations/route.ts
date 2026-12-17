import { getStore } from "@/lib/server/store";
import { getViewer } from "@/lib/server/session";
import { errorResponse, jsonResponse } from "@/lib/server/http";
import { toCreationView } from "@/lib/server/view";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Scope = "recent" | "mine" | "liked";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const scopeParam = url.searchParams.get("scope") || "recent";
  const scope: Scope = scopeParam === "mine" || scopeParam === "liked" ? scopeParam : "recent";
  const rawLimit = Number(url.searchParams.get("limit") || 12);
  const limit = Number.isFinite(rawLimit) ? Math.min(24, Math.max(1, Math.floor(rawLimit))) : 12;

  const viewer = await getViewer();
  const store = getStore();

  try {
    if ((scope === "mine" || scope === "liked") && !viewer) {
      return errorResponse("Inicia sesión para ver tu colección.", 401, "unauthorized");
    }

    const viewerId = viewer?.id ?? null;
    const items =
      scope === "mine"
        ? await store.listByOwner(viewer!.id, { limit, viewerId })
        : scope === "liked"
          ? await store.listLikedByUser(viewer!.id, { limit, viewerId })
          : await store.listRecent({ limit, viewerId });

    return jsonResponse({ creations: items.map((item) => toCreationView(item)) });
  } catch (error) {
    console.error("[creations] list error", error);
    return errorResponse("No se pudo cargar la galería.", 500, "list_failed");
  }
}
