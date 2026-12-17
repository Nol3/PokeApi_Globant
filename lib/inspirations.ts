import type { GenerateRequest } from "./validation";

/** Ideas listas para el botón "Sorpréndeme" y para la galería de ejemplos. */
export const INSPIRATIONS: GenerateRequest[] = [
  {
    name: "Pyrofel",
    type: "fire",
    style: "fierce",
    frame: "illustration-rare",
    description:
      "Zorro pequeño de pelaje cobrizo cuya cola es una llama viva; salta entre rocas volcánicas dejando estelas de ascuas.",
  },
  {
    name: "Truenox",
    type: "electric",
    style: "cute",
    frame: "classic-holo",
    description:
      "Nutria redonda de tormenta con bigotes de relámpago y mejillas que brillan como bombillas; siempre sonríe antes de soltar un chispazo.",
  },
  {
    name: "Verdrak",
    type: "grass",
    style: "mystical",
    frame: "special-art",
    description:
      "Cría de dragón de musgo con cuernos de hojas y una cola de enredadera que florece al anochecer en un bosque encantado.",
  },
  {
    name: "Aurelyn",
    type: "fairy",
    style: "mystical",
    frame: "gold-secret",
    description:
      "Búho celestial de plumas doradas con ojos de luna y alas bordadas de estrellas; vigila los sueños desde un jardín flotante.",
  },
  {
    name: "Maren",
    type: "water",
    style: "elemental",
    frame: "illustration-rare",
    description:
      "Delfín de agua líquida que cambia de forma, con aletas de espuma y un corazón de perla que brilla bajo las olas.",
  },
  {
    name: "Glaswick",
    type: "ice",
    style: "cute",
    frame: "classic-holo",
    description:
      "Pingüino diminuto de hielo transparente con una bufanda de escarcha y copos de nieve girando alrededor de su cabeza.",
  },
  {
    name: "Ferrumo",
    type: "steel",
    style: "robotic",
    frame: "special-art",
    description:
      "Autómata con forma de erizo construido con engranajes de latón y un farol encendido en el pecho que guía a los viajeros.",
  },
  {
    name: "Nyxol",
    type: "ghost",
    style: "ancient",
    frame: "gold-secret",
    description:
      "Farol antiguo poseído por un espíritu curioso, cubierto de musgo y runas que brillan con una luz violeta al caer la noche.",
  },
  {
    name: "Sage",
    type: "psychic",
    style: "mystical",
    frame: "illustration-rare",
    description:
      "Gato de cristal con un tercer ojo luminoso que flota entre constelaciones y convierte los sueños en pequeñas estrellas.",
  },
  {
    name: "Bramblex",
    type: "bug",
    style: "ancient",
    frame: "classic-holo",
    description:
      "Escarabajo gigante con caparazón de ámbar y élitros cubiertos de musgo; por la noche su cuerpo se llena de luciérnagas.",
  },
];

/** Descripciones en inglés para el botón "Surprise me" cuando el idioma es EN. */
export const INSPIRATION_EN: Record<string, string> = {
  Pyrofel: "Small copper-furred fox whose tail is a living flame; it leaps between volcanic rocks leaving trails of embers.",
  Truenox: "Round storm otter with lightning whiskers and cheeks that glow like bulbs; it always smiles before letting out a spark.",
  Verdrak: "Moss dragon hatchling with leaf horns and a vine tail that blossoms at dusk in an enchanted forest.",
  Aurelyn: "Celestial owl with golden feathers, moon eyes and wings embroidered with stars; it guards dreams from a floating garden.",
  Maren: "Liquid-water dolphin that changes shape, with foam fins and a pearl heart that shines beneath the waves.",
  Glaswick: "Tiny transparent-ice penguin with a frost scarf and snowflakes spinning around its head.",
  Ferrumo: "Hedgehog-shaped automaton built from brass gears with a lit lantern on its chest that guides travellers.",
  Nyxol: "Ancient lantern possessed by a curious spirit, covered in moss and runes that glow violet after dark.",
  Sage: "Crystal cat with a luminous third eye that floats among constellations and turns dreams into little stars.",
  Bramblex: "Giant beetle with an amber shell and moss-covered wing cases; at night its body fills with fireflies.",
};

export function pickRandomInspiration(excludeName?: string, locale: "es" | "en" = "es"): GenerateRequest {
  const pool = INSPIRATIONS.filter((item) => item.name !== excludeName);
  const picked = pool[Math.floor(Math.random() * pool.length)] ?? INSPIRATIONS[0];
  if (locale === "en" && INSPIRATION_EN[picked.name]) {
    return { ...picked, description: INSPIRATION_EN[picked.name] };
  }
  return picked;
}
