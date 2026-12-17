import { describe, expect, it } from "vitest";
import {
  cleanText,
  creationIdSchema,
  editTokenSchema,
  firstIssueMessage,
  generateRequestSchema,
  setGenerateSchema,
  updateCreationSchema,
  variationRequestSchema,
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


describe("generateRequestSchema con foto de referencia", () => {
  const reference = {
    dataUrl: `data:image/jpeg;base64,${"A".repeat(80)}`,
    palette: ["#112233", "#AABBCC"],
    typeHint: "fire" as const,
  };

  it("permite descripción vacía si hay una foto válida", () => {
    const parsed = generateRequestSchema.safeParse({ ...valid, description: "", reference });
    expect(parsed.success).toBe(true);
    if (parsed.success) expect(parsed.data.description).toBe("");
  });

  it("sigue rechazando una descripción de 1 a 7 caracteres aunque haya foto", () => {
    const parsed = generateRequestSchema.safeParse({ ...valid, description: "corto", reference });
    expect(parsed.success).toBe(false);
    if (!parsed.success) expect(firstIssueMessage(parsed.error)).toMatch(/al menos 8 caracteres/);
  });

  it("rechaza referencias que no sean data URL de imagen admitida", () => {
    for (const bad of [
      "https://example.com/foto.jpg",
      "data:image/gif;base64,AAAA",
      "data:image/jpeg;base64,@@@",
    ]) {
      expect(generateRequestSchema.safeParse({ ...valid, description: "", reference: { dataUrl: bad } }).success).toBe(false);
    }
    expect(
      generateRequestSchema.safeParse({ ...valid, reference: { ...reference, palette: ["rojo"] } }).success,
    ).toBe(false);
  });
});

describe("esquemas de edición, variación y set", () => {
  const edited = {
    name: "Pyrofel II",
    description: "Un zorro de ascuas con cola de llama que salta entre volcanes.",
    hp: 180,
    category: "Cría de magma",
    abilityName: "Corazón de Ascua",
    abilityDescription: "Al entrar en combate reduce el ataque del rival.",
    moves: [
      { name: "Aliento de Fuego", cost: 1, damage: 30, description: "Lanza una llamarada incandescente." },
      { name: "Espiral de Ceniza", cost: 3, damage: 110, description: "Libera ceniza volcánica en espiral." },
    ],
    flavor: "Los exploradores ven chispas cuando pasa.",
  };

  it("acepta una edición completa y válida", () => {
    const parsed = updateCreationSchema.safeParse(edited);
    expect(parsed.success).toBe(true);
  });

  it("rechaza PS fuera de rango, ataques de más o textos vacíos", () => {
    expect(updateCreationSchema.safeParse({ ...edited, hp: 5 }).success).toBe(false);
    expect(updateCreationSchema.safeParse({ ...edited, hp: 9999 }).success).toBe(false);
    expect(
      updateCreationSchema.safeParse({ ...edited, moves: [edited.moves[0]] }).success,
    ).toBe(false);
    expect(updateCreationSchema.safeParse({ ...edited, flavor: "x" }).success).toBe(false);
    expect(
      updateCreationSchema.safeParse({
        ...edited,
        moves: [{ ...edited.moves[0], cost: 9 }, edited.moves[1]],
      }).success,
    ).toBe(false);
  });

  it("valida variaciones, sets y tokens de edición", () => {
    expect(variationRequestSchema.safeParse({ kind: "art" }).success).toBe(true);
    expect(variationRequestSchema.safeParse({ kind: "sheet" }).success).toBe(true);
    expect(variationRequestSchema.safeParse({ kind: "otra" }).success).toBe(false);

    const set = { theme: "espíritus del bosque otoñal", setName: "Roble", style: "mystical", frame: "special-art" };
    expect(setGenerateSchema.safeParse(set).success).toBe(true);
    expect(setGenerateSchema.safeParse({ ...set, theme: "x" }).success).toBe(false);
    expect(setGenerateSchema.safeParse({ ...set, setName: "<b>" }).success).toBe(false);

    expect(editTokenSchema.safeParse("a".repeat(32)).success).toBe(true);
    expect(editTokenSchema.safeParse("zz").success).toBe(false);
  });
});
