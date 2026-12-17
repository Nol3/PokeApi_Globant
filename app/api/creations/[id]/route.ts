import { creationIdSchema } from "@/lib/validation";
import { getStore } from "@/lib/server/store";
import { getViewer } from "@/lib/server/session";
import { errorResponse, jsonResponse } from "@/lib/server/http";
import { toCreationView } from "@/lib/server/view";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const parsedId = creationIdSchema.safeParse(id);
  if (!parsedId.success) {
    return errorResponse("Identificador no válido.", 400, "invalid_id");
  }
  try {
    const viewer = await getViewer();
    const creation = await getStore().getCreation(parsedId.data, viewer?.id ?? null);
    if (!creation) {
      return errorResponse("Esa criatura no existe o ha caducado.", 404, "not_found");
    }
    return jsonResponse({ creation: toCreationView(creation) });
  } catch (error) {
    console.error("[creations/:id] get error", error);
    return errorResponse("No se pudo cargar la criatura.", 500, "get_failed");
  }
}
