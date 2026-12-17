import { generateCreature } from "./creature";
import { INSPIRATIONS } from "./inspirations";
import { buildCreaturePrompt } from "./prompt";
import type { CreationView } from "./shared/types";

const SHOWCASE = [
  { id: "example-pyrofel", inspirationIndex: 0, image: "/showcase/pyrofel.jpg" },
  { id: "example-truenox", inspirationIndex: 1, image: "/showcase/truenox.jpg" },
  { id: "example-verdrak", inspirationIndex: 2, image: "/showcase/verdrak.jpg" },
  { id: "example-aurelyn", inspirationIndex: 3, image: "/showcase/aurelyn.jpg" },
] as const;

/** Criaturas de ejemplo (estáticas, sin base de datos) para la vista inicial y "Explorar". */
export const EXAMPLE_CREATIONS: CreationView[] = SHOWCASE.map(
  ({ id, inspirationIndex, image }) => {
    const base = INSPIRATIONS[inspirationIndex];
    return {
      id,
      createdAt: "2026-12-01T10:00:00.000Z",
      ownerId: null,
      name: base.name,
      type: base.type,
      style: base.style,
      frame: base.frame,
      description: base.description,
      prompt: buildCreaturePrompt(base),
      creature: generateCreature(base),
      provider: "demo",
      model: "procedural-svg",
      latencyMs: 0,
      likes: 0,
      liked: false,
      imageUrl: image,
      isExample: true,
    };
  },
);
