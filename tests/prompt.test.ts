import { describe, expect, it } from "vitest";
import { buildCreaturePrompt, stableSeed, stripTrademarkTerms } from "@/lib/prompt";

const base = {
  name: "Pyrofel",
  description: "Un zorro de ascuas con cola de llama que salta entre rocas volcánicas.",
  type: "fire" as const,
  style: "fierce" as const,
  frame: "illustration-rare" as const,
};

describe("buildCreaturePrompt", () => {
  it("incluye tipo, estilo, acabado y la descripción del usuario", () => {
    const prompt = buildCreaturePrompt(base);
    expect(prompt).toContain("Fire-type");
    expect(prompt).toContain("Pyrofel");
    expect(prompt).toContain("zorro de ascuas");
    expect(prompt).toContain("powerful fierce stance");
    expect(prompt).toContain("modern illustration-rare collectible card artwork");
    expect(prompt).toContain("#FF9E3D");
  });

  it("prohíbe texto, marcos, logos y personajes con derechos", () => {
    const prompt = buildCreaturePrompt(base);
    expect(prompt).toMatch(/No text, no letters, no numbers, no card frame/);
    expect(prompt).toMatch(/no logos, no watermarks/);
    expect(prompt).toMatch(/original character design unrelated to any existing franchise/);
  });

  it("sanea HTML, caracteres de control y términos con marca registrada", () => {
    const dirty = "<script>alert('x')</script> Un Pikachu de fuego\ncon cola de Charizard\u0007";
    const prompt = buildCreaturePrompt({ ...base, name: "<b>Pikachu</b>", description: dirty });
    expect(prompt).not.toMatch(/<script|<\/script>|<b>|Pikachu|Charizard/i);
    expect(prompt).toContain("original fantasy creature");
    expect(prompt).not.toMatch(/[\u0000-\u001f]/);
  });

  it("funciona con descripciones largas sin superar el límite razonable", () => {
    const prompt = buildCreaturePrompt({ ...base, description: "dragón ".repeat(200) });
    expect(prompt.length).toBeLessThan(1800);
  });
});

describe("stripTrademarkTerms", () => {
  it("sustituye nombres conocidos y conserva el resto", () => {
    expect(stripTrademarkTerms("Un pokémon como Mewtwo pero de agua")).toBe(
      "Un original fantasy creature como original fantasy creature pero de agua",
    );
  });
});

describe("stableSeed", () => {
  it("es determinista y sensible a los cambios", () => {
    expect(stableSeed("a", "b")).toBe(stableSeed("a", "b"));
    expect(stableSeed("a", "b")).not.toBe(stableSeed("a", "c"));
    expect(Number.isInteger(stableSeed("x"))).toBe(true);
  });
});


describe("buildCreaturePrompt con foto de referencia", () => {
  it("añade la cláusula de referencia y la paleta solo cuando se pide", () => {
    const without = buildCreaturePrompt(base);
    const withRef = buildCreaturePrompt(base, { hasReference: true, palette: ["#112233", "no-valido", "#AABBCC"] });
    expect(without).not.toContain("Reference photo guidance");
    expect(withRef).toContain("Reference photo guidance");
    expect(withRef).toContain("do not reproduce its subject");
    expect(withRef).toContain("Palette hint: #112233, #AABBCC.");
    expect(withRef).not.toContain("no-valido");
    expect(withRef).toMatch(/No text, no letters, no numbers, no card frame/);
  });
});
