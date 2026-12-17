import { describe, expect, it } from "vitest";
import {
  EN,
  LOCALES,
  normalizeLocale,
  SITE_META,
  translate,
  type Locale,
} from "@/lib/i18n/dictionary";
import { resolveActor } from "@/lib/server/actor";

describe("i18n", () => {
  it("en español devuelve la clave e interpola variables", () => {
    expect(translate("es", "Forjar criatura")).toBe("Forjar criatura");
    expect(translate("es", "Set «{name}» · {count} cartas", { name: "Roble", count: 4 })).toBe(
      "Set «Roble» · 4 cartas",
    );
    expect(translate("es", "Hola {missing}", {})).toBe("Hola {missing}");
  });

  it("en inglés traduce las claves conocidas y conserva el resto", () => {
    expect(translate("en", "Forjar criatura")).toBe("Forge creature");
    expect(translate("en", "Set «{name}» · {count} cartas", { name: "Oak", count: 4 })).toBe(
      "Set «Oak» · 4 cards",
    );
    expect(translate("en", "Clave inexistente")).toBe("Clave inexistente");
  });

  it("el diccionario cubre la interfaz principal y los metadatos existen en ambos idiomas", () => {
    for (const key of [
      "Crear mi set",
      "Abrir sobre diario",
      "Remixar",
      "Carta descargada",
      "Perfil de creador",
      "Descargar set (ZIP)",
      "Misiones de colección",
    ]) {
      expect(EN[key], key).toBeTruthy();
      expect(EN[key]).not.toBe(key);
    }
    for (const locale of LOCALES) {
      const meta = SITE_META[locale as Locale];
      expect(meta.titleDefault.length).toBeGreaterThan(10);
      expect(meta.description.length).toBeGreaterThan(40);
      expect(meta.featureList.length).toBeGreaterThanOrEqual(5);
    }
    expect(SITE_META.en.titleDefault).not.toBe(SITE_META.es.titleDefault);
  });

  it("normaliza el idioma desconocido a español", () => {
    expect(normalizeLocale("en")).toBe("en");
    expect(normalizeLocale("ES")).toBe("es");
    expect(normalizeLocale("fr")).toBe("es");
    expect(normalizeLocale(undefined)).toBe("es");
  });
});

describe("resolveActor", () => {
  it("los usuarios autenticados usan su id y nombre", () => {
    const actor = resolveActor(new Request("http://localhost/"), { id: "12345", name: "Nol3" });
    expect(actor).toEqual({
      actorId: "12345",
      actorName: "Nol3",
      guestCookieId: null,
      isGuest: false,
    });
  });

  it("los invitados reutilizan la cookie pf_actor o reciben un uuid nuevo", () => {
    const known = "11111111-2222-3333-4444-555555555555";
    const withCookie = resolveActor(
      new Request("http://localhost/", { headers: { cookie: `foo=bar; pf_actor=${known}` } }),
      null,
    );
    expect(withCookie).toEqual({
      actorId: `guest:${known}`,
      actorName: null,
      guestCookieId: known,
      isGuest: true,
    });

    const fresh = resolveActor(new Request("http://localhost/"), null);
    expect(fresh.isGuest).toBe(true);
    expect(fresh.guestCookieId).toMatch(/^[a-f0-9-]{36}$/);
    expect(fresh.actorId).toBe(`guest:${fresh.guestCookieId}`);

    const invalid = resolveActor(
      new Request("http://localhost/", { headers: { cookie: "pf_actor=not-a-uuid" } }),
      null,
    );
    expect(invalid.guestCookieId).not.toBe("not-a-uuid");
  });
});
