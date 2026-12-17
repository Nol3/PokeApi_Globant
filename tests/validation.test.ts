import { describe, expect, it } from "vitest";
import {
  cleanText,
  creationIdSchema,
  firstIssueMessage,
  generateRequestSchema,
} from "@/lib/validation";

const valid = {
  name: "  Pyrofel  ",
  description: "Un zorro de ascuas con cola de llama.",
  type: "fire",
  style: "fierce",
  frame: "illustration-rare",
};

describe("generateRequestSchema", () => {
  it("acepta datos válidos, recorta y normaliza espacios", () => {
    const parsed = generateRequestSchema.safeParse({ ...valid, name: "  Pyro   fel " });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.name).toBe("Pyro fel");
    }
  });

  it("rechaza descripciones demasiado cortas y tipos inventados", () => {
    expect(generateRequestSchema.safeParse({ ...valid, description: "corto" }).success).toBe(false);
    expect(generateRequestSchema.safeParse({ ...valid, type: "hielo" }).success).toBe(false);
    expect(generateRequestSchema.safeParse({ ...valid, frame: "legendary" }).success).toBe(false);
  });

  it("rechaza HTML y caracteres raros en el nombre", () => {
    expect(generateRequestSchema.safeParse({ ...valid, name: "<script>x</script>" }).success).toBe(false);
    expect(generateRequestSchema.safeParse({ ...valid, name: "A" }).success).toBe(false);
    expect(generateRequestSchema.safeParse({ ...valid, name: "a".repeat(33) }).success).toBe(false);
  });

  it("acepta nombres con acentos, apóstrofes y guiones", () => {
    expect(generateRequestSchema.safeParse({ ...valid, name: "Nyx'ara-Ñu" }).success).toBe(true);
  });

  it("devuelve el primer mensaje de error legible", () => {
    const parsed = generateRequestSchema.safeParse({ ...valid, description: "" });
    expect(parsed.success).toBe(false);
    if (!parsed.success) {
      expect(firstIssueMessage(parsed.error)).toMatch(/al menos 8 caracteres/);
    }
  });
});

describe("cleanText", () => {
  it("elimina etiquetas, controles y colapsa espacios", () => {
    expect(cleanText("Hola <b>mundo</b>\n  con\tcontrol\u0000")).toBe("Hola mundo con control");
  });
});

describe("creationIdSchema", () => {
  it("acepta UUID y rechaza path traversal", () => {
    expect(creationIdSchema.safeParse("2eb38b70-6219-4313-8dd1-3682c0037c62").success).toBe(true);
    expect(creationIdSchema.safeParse("../etc/passwd").success).toBe(false);
    expect(creationIdSchema.safeParse("abc").success).toBe(false);
  });
});
