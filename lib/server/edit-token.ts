import { createHash, randomBytes } from "node:crypto";

/** Token aleatorio de 32 hex que se entrega una sola vez al creador invitado. */
export function createEditToken(): string {
  return randomBytes(16).toString("hex");
}

export function hashEditToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function isEditTokenValid(storedHash: string | null | undefined, token: string): boolean {
  if (!storedHash || !/^[a-f0-9]{32}$/i.test(token)) return false;
  const candidate = hashEditToken(token.toLowerCase());
  // Comparación en tiempo constante (ambos hashes tienen 64 caracteres hex).
  let diff = 0;
  for (let i = 0; i < storedHash.length; i += 1) {
    diff |= storedHash.charCodeAt(i) ^ candidate.charCodeAt(i);
  }
  return diff === 0 && storedHash.length === candidate.length;
}

/** ¿Puede el visitante editar esta creación? Dueño autenticado o token de invitado. */
export function canManageCreation(
  creation: { ownerId: string | null; editTokenHash: string | null },
  viewerId: string | null | undefined,
  providedToken: string | null | undefined,
): boolean {
  if (creation.ownerId && viewerId && creation.ownerId === viewerId) return true;
  if (providedToken && isEditTokenValid(creation.editTokenHash, providedToken)) return true;
  return false;
}

export function readEditToken(request: Request): string | null {
  const raw = request.headers.get("x-edit-token")?.trim().toLowerCase();
  if (!raw) return null;
  return /^[a-f0-9]{32}$/.test(raw) ? raw : null;
}
