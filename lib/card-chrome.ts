import type { Locale } from "./i18n/dictionary";

/** Etiquetas fijas que se dibujan dentro de la carta y en su imagen social. */
export interface CardChromeLabels {
  hp: string;
  ability: string;
  weakness: string;
  retreat: string;
  illustrator: string;
  illustrationAlt: (name: string, type: string) => string;
  og: {
    cardEyebrow: string;
    fallbackHeadline: string;
    fallbackSub: string;
    fallbackLine: string;
    abilityPrefix: string;
    cta: string;
    illustrator: string;
  };
}

export const CARD_CHROME: Record<Locale, CardChromeLabels> = {
  es: {
    hp: "PS",
    ability: "Habilidad",
    weakness: "Debilidad",
    retreat: "Retirada",
    illustrator: "Illus. PokéForge AI",
    illustrationAlt: (name, type) => `Ilustración de ${name}, criatura de tipo ${type}`,
    og: {
      cardEyebrow: "POKÉFORGE AI · CARTA TCG",
      fallbackHeadline: "Forja criaturas imposibles.",
      fallbackSub: "Llévate su carta TCG.",
      fallbackLine: "IA generativa · Holo interactivo · PNG 1575 × 2200",
      abilityPrefix: "Habilidad:",
      cta: "Crea tu carta gratis",
      illustrator: "PFX · Ilus. PokéForge AI",
    },
  },
  en: {
    hp: "HP",
    ability: "Ability",
    weakness: "Weakness",
    retreat: "Retreat",
    illustrator: "Illus. PokéForge AI",
    illustrationAlt: (name, type) => `Illustration of ${name}, a ${type}-type creature`,
    og: {
      cardEyebrow: "POKÉFORGE AI · TCG CARD",
      fallbackHeadline: "Forge impossible creatures.",
      fallbackSub: "Take home their TCG card.",
      fallbackLine: "Generative AI · Interactive holo · PNG 1575 × 2200",
      abilityPrefix: "Ability:",
      cta: "Create your card free",
      illustrator: "PFX · Illus. PokéForge AI",
    },
  },
};

export function cardChrome(locale: Locale): CardChromeLabels {
  return CARD_CHROME[locale] ?? CARD_CHROME.es;
}
