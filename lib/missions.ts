import type { CreationView } from "./shared/types";

export const MISSION_IDS = ["types", "finishes", "forge", "pack", "set", "photo"] as const;
export type MissionId = (typeof MISSION_IDS)[number];

export interface MissionDefinition {
  id: MissionId;
  goal: number;
  title: string;
  titleEn: string;
  description: string;
  descriptionEn: string;
}

export const MISSION_DEFS: readonly MissionDefinition[] = [
  {
    id: "types",
    goal: 6,
    title: "Explorador elemental",
    titleEn: "Elemental explorer",
    description: "Forja criaturas de al menos 6 tipos elementales distintos.",
    descriptionEn: "Forge creatures from at least 6 different elemental types.",
  },
  {
    id: "finishes",
    goal: 4,
    title: "Coleccionista de acabados",
    titleEn: "Finish collector",
    description: "Crea cartas con los 4 acabados: clásica, ilustración rara, arte especial y secreta dorada.",
    descriptionEn: "Create cards in all 4 finishes: classic, illustration rare, special art and gold secret.",
  },
  {
    id: "forge",
    goal: 8,
    title: "Forjador constante",
    titleEn: "Steady forger",
    description: "Acumula 8 criaturas originales en tu colección.",
    descriptionEn: "Gather 8 original creatures in your collection.",
  },
  {
    id: "pack",
    goal: 1,
    title: "Primer sobre",
    titleEn: "First pack",
    description: "Abre tu sobre diario y añade su carta sorpresa a tu colección.",
    descriptionEn: "Open your daily pack and add its surprise card to your collection.",
  },
  {
    id: "set",
    goal: 1,
    title: "Arquitecto de sets",
    titleEn: "Set architect",
    description: "Completa un set de 4 cartas con su tema y numeración.",
    descriptionEn: "Complete a 4-card set with its theme and numbering.",
  },
  {
    id: "photo",
    goal: 1,
    title: "Retratista",
    titleEn: "Portrait artist",
    description: "Forja una criatura inspirada en una foto de referencia.",
    descriptionEn: "Forge a creature inspired by a reference photo.",
  },
];

export interface MissionProgress {
  id: MissionId;
  progress: number;
  goal: number;
  done: boolean;
}

type MissionCreation = Pick<CreationView, "type" | "frame" | "source" | "reference" | "set">;

/** Calcula el progreso de las misiones a partir de las creaciones del actor. */
export function computeMissions(creations: readonly MissionCreation[]): MissionProgress[] {
  const distinctTypes = new Set(creations.map((item) => item.type)).size;
  const distinctFrames = new Set(creations.map((item) => item.frame)).size;
  const hasPack = creations.some((item) => item.source === "pack");
  const hasPhoto = creations.some((item) => Boolean(item.reference));

  const setCounts = new Map<string, number>();
  for (const item of creations) {
    if (!item.set?.id) continue;
    setCounts.set(item.set.id, (setCounts.get(item.set.id) ?? 0) + 1);
  }
  const completeSet = Array.from(setCounts.values()).some(
    (count) => count >= (creations.find((item) => item.set?.id)?.set?.size ?? 4),
  );

  const raw: Record<MissionId, number> = {
    types: distinctTypes,
    finishes: distinctFrames,
    forge: creations.length,
    pack: hasPack ? 1 : 0,
    set: completeSet ? 1 : 0,
    photo: hasPhoto ? 1 : 0,
  };

  return MISSION_DEFS.map((definition) => {
    const progress = Math.min(definition.goal, raw[definition.id]);
    return {
      id: definition.id,
      progress,
      goal: definition.goal,
      done: progress >= definition.goal,
    };
  });
}
