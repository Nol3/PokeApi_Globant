import { computeMissions } from "@/lib/missions";
import { getStore } from "@/lib/server/store";
import { getViewer } from "@/lib/server/session";
import { applyActorCookie, resolveActor } from "@/lib/server/actor";
import { jsonResponse } from "@/lib/server/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const viewer = await getViewer();
  const actor = resolveActor(request, viewer);
  try {
    const creations = await getStore().listByOwner(actor.actorId, { limit: 48 });
    const missions = computeMissions(creations);
    return applyActorCookie(
      jsonResponse({
        missions,
        completed: missions.filter((mission) => mission.done).length,
        total: missions.length,
        isGuest: actor.isGuest,
      }),
      actor,
    );
  } catch (error) {
    console.error("[missions] unexpected error", error);
    return jsonResponse({ missions: [], completed: 0, total: 0, isGuest: actor.isGuest }, 200);
  }
}
