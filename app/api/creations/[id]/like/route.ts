import { creationIdSchema } from "@/lib/validation";
import { getStore } from "@/lib/server/store";
import { getViewer } from "@/lib/server/session";
import { errorResponse, jsonResponse } from "@/lib/server/http";
import { checkRateLimit } from "@/lib/server/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function handleLike(request: Request, context: { params: Promise<{ id: string }> }, liked: boolean) {
  const viewer = await getViewer();
  if (!viewer) {
    return errorResponse(
      "Inicia sesión con GitHub para guardar criaturas en tu colección.",
      401,
      "unauthorized",
    );
  }

  const rate = checkRateLimit(`like:${viewer.id}`, 120, 60 * 1000);
  if (!rate.allowed) {
    return errorResponse("Demasiadas acciones seguidas. Espera un momento.", 429, "rate_limited");
  }

  const { id } = await context.params;
  const parsedId = creationIdSchema.safeParse(id);
  if (!parsedId.success) {
    return errorResponse("Identificador no válido.", 400, "invalid_id");
  }

  try {
    const result = await getStore().setLike(viewer.id, parsedId.data, liked);
    if (!result) {
      return errorResponse("Esa criatura ya no existe.", 404, "not_found");
    }
    return jsonResponse(result);
  } catch (error) {
    console.error("[creations/:id/like] error", error);
    return errorResponse("No se pudo actualizar la colección.", 500, "like_failed");
  }
}

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  return handleLike(request, context, true);
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  return handleLike(request, context, false);
}
