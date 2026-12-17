import { randomUUID } from "node:crypto";
import type { NextResponse } from "next/server";
import type { Viewer } from "./session";

export const ACTOR_COOKIE = "pf_actor";

export interface Actor {
  /** Identidad usada como ownerId: id de GitHub o `guest:<uuid>` para invitados. */
  actorId: string;
  actorName: string | null;
  /** uuid de la cookie de invitado (solo si no hay sesión). */
  guestCookieId: string | null;
  isGuest: boolean;
}

const UUID_RE = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;

/**
 * Resuelve la identidad del creador: usuarios autenticados usan su id de GitHub;
 * los invitados reciben una cookie httpOnly estable para poder abrir el sobre
 * diario y seguir sus misiones sin crear cuenta.
 */
export function resolveActor(request: Request, viewer: Viewer | null): Actor {
  if (viewer?.id) {
    return { actorId: viewer.id, actorName: viewer.name ?? null, guestCookieId: null, isGuest: false };
  }
  const cookieHeader = request.headers.get("cookie") || "";
  const match = new RegExp(`(?:^|;\\s*)${ACTOR_COOKIE}=([^;]+)`).exec(cookieHeader);
  const candidate = match ? decodeURIComponent(match[1]).trim() : "";
  const guestCookieId = UUID_RE.test(candidate) ? candidate.toLowerCase() : randomUUID();
  return {
    actorId: `guest:${guestCookieId}`,
    actorName: null,
    guestCookieId,
    isGuest: true,
  };
}

/** Fija (o refresca) la cookie de invitado en la respuesta. */
export function applyActorCookie(response: NextResponse, actor: Actor): NextResponse {
  if (actor.guestCookieId) {
    response.cookies.set(ACTOR_COOKIE, actor.guestCookieId, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
      secure: process.env.NODE_ENV === "production",
    });
  }
  return response;
}
