import {
  creationIdSchema,
  firstIssueMessage,
  updateCreationSchema,
} from "@/lib/validation";
import { getStore } from "@/lib/server/store";
import { getViewer } from "@/lib/server/session";
import { errorResponse, jsonResponse, readJsonBody } from "@/lib/server/http";
import { toCreationView } from "@/lib/server/view";
import { canManageCreation, readEditToken } from "@/lib/server/edit-token";
import type { Creature } from "@/lib/shared/types";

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

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const parsedId = creationIdSchema.safeParse(id);
  if (!parsedId.success) {
    return errorResponse("Identificador no válido.", 400, "invalid_id");
  }
  const body = await readJsonBody(request);
  if (!body.ok) {
    return errorResponse("El cuerpo de la petición debe ser JSON válido.", 400, "invalid_json");
  }
  const parsed = updateCreationSchema.safeParse(body.value);
  if (!parsed.success) {
    return errorResponse(firstIssueMessage(parsed.error), 422, "validation_error");
  }

  try {
    const viewer = await getViewer();
    const store = getStore();
    const existing = await store.getCreation(parsedId.data, viewer?.id ?? null);
    if (!existing) {
      return errorResponse("Esa criatura no existe o ha caducado.", 404, "not_found");
    }
    const token = readEditToken(request);
    if (!canManageCreation(existing, viewer?.id, token)) {
      return errorResponse(
        "Solo quien forjó esta carta puede editarla. Vuelve a crear la tuya o inicia sesión con su cuenta.",
        403,
        "forbidden",
      );
    }

    const data = parsed.data;
    const creature: Creature = {
      ...existing.creature,
      hp: data.hp,
      category: data.category,
      ability: { name: data.abilityName, description: data.abilityDescription },
      moves: [
        { ...data.moves[0] },
        { ...data.moves[1] },
      ],
      flavor: data.flavor,
    };
    const updated = await store.updateCreation(
      parsedId.data,
      { name: data.name, description: data.description, creature },
      viewer?.id ?? null,
    );
    if (!updated) {
      return errorResponse("Esa criatura no existe o ha caducado.", 404, "not_found");
    }
    return jsonResponse({ creation: toCreationView(updated) });
  } catch (error) {
    console.error("[creations/:id] patch error", error);
    return errorResponse("No se pudo guardar la carta editada.", 500, "update_failed");
  }
}
