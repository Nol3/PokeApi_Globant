import { describe, expect, it } from "vitest";
import { cardChrome, CARD_CHROME } from "@/lib/card-chrome";
import manifest from "@/app/manifest";

describe("cardChrome: etiquetas del chrome de la carta", () => {
  it("en español conserva PS, Habilidad, Debilidad y Retirada", () => {
    const es = cardChrome("es");
    expect(es.hp).toBe("PS");
    expect(es.ability).toBe("Habilidad");
    expect(es.weakness).toBe("Debilidad");
    expect(es.retreat).toBe("Retirada");
    expect(es.illustrator).toBe("Illus. PokéForge AI");
    expect(es.illustrationAlt("Pyrofel", "Fuego")).toContain("Pyrofel");
    expect(es.og.cardEyebrow).toBe("POKÉFORGE AI · CARTA TCG");
    expect(es.og.cta).toBe("Crea tu carta gratis");
  });

  it("en inglés traduce las etiquetas y conserva los placeholders de la imagen social", () => {
    const en = cardChrome("en");
    expect(en.hp).toBe("HP");
    expect(en.ability).toBe("Ability");
    expect(en.weakness).toBe("Weakness");
    expect(en.retreat).toBe("Retreat");
    expect(en.illustrationAlt("Pyrofel", "Fire")).toBe("Illustration of Pyrofel, a Fire-type creature");
    expect(en.og.cardEyebrow).toBe("POKÉFORGE AI · TCG CARD");
    expect(en.og.abilityPrefix).toBe("Ability:");
    expect(en.og.cta).toBe("Create your card free");
    expect(en.og.fallbackHeadline).not.toBe(CARD_CHROME.es.og.fallbackHeadline);
    expect(en.og.fallbackLine).toContain("PNG 1575 × 2200");
  });
});

describe("manifest PWA", () => {
  it("declara instalación standalone, iconos 192/512/maskable y atajos", () => {
    const m = manifest();
    expect(m.name).toContain("PokéForge");
    expect(m.short_name).toBe("PokéForge");
    expect(m.display).toBe("standalone");
    expect(m.start_url).toMatch(/^\//);
    expect(m.theme_color).toBe("#060812");
    const icons = m.icons ?? [];
    expect(icons.map((icon) => icon.sizes)).toEqual(
      expect.arrayContaining(["192x192", "512x512"]),
    );
    expect(icons.some((icon) => icon.purpose === "maskable" && icon.src)).toBe(true);
    expect((m.shortcuts ?? []).length).toBeGreaterThanOrEqual(2);
  });
});
