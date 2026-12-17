import { z } from "zod";
import { CARD_FRAMES, CREATURE_STYLES, POKEMON_TYPES } from "./shared/pokemon";

export const NAME_PATTERN = /^[\p{L}\p{N}][\p{L}\p{N}\s'’.-]*$/u;

const nameField = z
  .string()
  .trim()
  .min(2, "El nombre necesita al menos 2 caracteres.")
  .max(32, "El nombre no puede superar los 32 caracteres.")
  .regex(NAME_PATTERN, "Usa solo letras, números, espacios, guiones o apóstrofes.")
  .transform((value) => value.replace(/\s+/g, " "));

export const referenceSchema = z.object({
  dataUrl: z
    .string()
    .min(32, "La foto de referencia no es válida.")
    .max(3_000_000, "La foto de referencia es demasiado grande.")
    .regex(
      /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/,
      "La foto debe ser JPG, PNG o WebP.",
    ),
  palette: z
    .array(z.string().regex(/^#[0-9a-fA-F]{6}$/, "Color no válido."))
    .max(6)
    .optional(),
  typeHint: z.enum(POKEMON_TYPES).optional(),
});

export type GenerateReference = z.output<typeof referenceSchema>;

export const generateRequestSchema = z
  .object({
    name: nameField,
    description: z
      .string()
      .trim()
      .max(400, "La descripción no puede superar los 400 caracteres.")
      .default(""),
    type: z.enum(POKEMON_TYPES, "Elige un tipo válido."),
    style: z.enum(CREATURE_STYLES, "Elige un estilo válido."),
    frame: z.enum(CARD_FRAMES, "Elige un acabado de carta válido."),
    /** Foto de referencia opcional (data URL ya reducida en el navegador). */
    reference: referenceSchema.optional(),
  })
  .superRefine((value, ctx) => {
    if (!value.reference) {
      if (value.description.length < 8) {
        ctx.addIssue({
          code: "custom",
          path: ["description"],
          message: "Describe tu criatura con al menos 8 caracteres.",
        });
      }
      return;
    }
    if (value.description.length > 0 && value.description.length < 8) {
      ctx.addIssue({
        code: "custom",
        path: ["description"],
        message: "La descripción debe tener al menos 8 caracteres o déjala vacía.",
      });
    }
  });

export type GenerateRequestInput = z.input<typeof generateRequestSchema>;
export type GenerateRequest = z.output<typeof generateRequestSchema>;

export const profileIdSchema = z
  .string()
  .trim()
  .regex(/^[A-Za-z0-9_-]{2,64}$/, "Identificador de perfil no válido.");

export const creationIdSchema = z
  .string()
  .regex(/^[a-z0-9-]{6,64}$/i, "Identificador no válido.");

const editedMoveSchema = z.object({
  name: z.string().trim().min(2, "Cada ataque necesita un nombre.").max(50),
  cost: z.number().int().min(1, "El coste mínimo es 1.").max(5, "El coste máximo es 5."),
  damage: z.number().int().min(10, "El daño mínimo es 10.").max(500, "El daño máximo es 500."),
  description: z.string().trim().min(8, "Describe el ataque con al menos 8 caracteres.").max(220),
});

export const updateCreationSchema = z.object({
  name: nameField,
  description: z
    .string()
    .trim()
    .min(8, "La descripción necesita al menos 8 caracteres.")
    .max(400, "La descripción no puede superar los 400 caracteres."),
  hp: z.number().int().min(10, "Los PS mínimos son 10.").max(600, "Los PS máximos son 600."),
  category: z.string().trim().min(2, "La categoría necesita al menos 2 caracteres.").max(60),
  abilityName: z.string().trim().min(2, "La habilidad necesita un nombre.").max(60),
  abilityDescription: z
    .string()
    .trim()
    .min(8, "Describe la habilidad con al menos 8 caracteres.")
    .max(220),
  moves: z
    .array(editedMoveSchema)
    .length(2, "La carta necesita exactamente dos ataques."),
  flavor: z
    .string()
    .trim()
    .min(8, "El texto de sabor necesita al menos 8 caracteres.")
    .max(240),
});

export type UpdateCreationInput = z.output<typeof updateCreationSchema>;

export const variationRequestSchema = z.object({
  kind: z.enum(["art", "sheet"], "Variación no válida."),
});

export const setGenerateSchema = z.object({
  theme: z
    .string()
    .trim()
    .min(6, "Describe el tema del set con al menos 6 caracteres.")
    .max(160, "El tema no puede superar los 160 caracteres."),
  setName: nameField,
  style: z.enum(CREATURE_STYLES, "Elige un estilo válido."),
  frame: z.enum(CARD_FRAMES, "Elige un acabado de carta válido."),
});

export type SetGenerateInput = z.output<typeof setGenerateSchema>;

export const editTokenSchema = z.string().regex(/^[a-f0-9]{32}$/i, "Token de edición no válido.");

export function firstIssueMessage(error: z.ZodError): string {
  return error.issues[0]?.message ?? "Los datos enviados no son válidos.";
}

/** Normaliza y elimina caracteres de control o etiquetas antes de construir prompts. */
export function cleanText(input: string): string {
  return input
    .replace(/<[^>]*>/g, " ")
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}
