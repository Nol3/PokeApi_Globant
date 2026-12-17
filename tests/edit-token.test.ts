import { describe, expect, it } from "vitest";
import {
  canManageCreation,
  createEditToken,
  hashEditToken,
  isEditTokenValid,
} from "@/lib/server/edit-token";

describe("edit token", () => {
  it("genera tokens de 32 hex y verificables por hash", () => {
    const token = createEditToken();
    expect(token).toMatch(/^[a-f0-9]{32}$/);
    const hash = hashEditToken(token);
    expect(hash).toMatch(/^[a-f0-9]{64}$/);
    expect(isEditTokenValid(hash, token)).toBe(true);
    expect(isEditTokenValid(hash, createEditToken())).toBe(false);
    expect(isEditTokenValid(hash, "no-es-un-token")).toBe(false);
    expect(isEditTokenValid(null, token)).toBe(false);
  });

  it("autoriza al dueño autenticado o a quien presenta el token correcto", () => {
    const token = createEditToken();
    const creation = { ownerId: "user-1", editTokenHash: hashEditToken(token) };
    expect(canManageCreation(creation, "user-1", null)).toBe(true);
    expect(canManageCreation(creation, "user-2", null)).toBe(false);
    expect(canManageCreation(creation, null, token)).toBe(true);
    expect(canManageCreation({ ownerId: null, editTokenHash: hashEditToken(token) }, null, token)).toBe(true);
    expect(canManageCreation(creation, null, null)).toBe(false);
    expect(canManageCreation({ ownerId: null, editTokenHash: null }, "user-1", token)).toBe(false);
  });
});
