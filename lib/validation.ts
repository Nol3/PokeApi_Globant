import { z } from "zod";
import { CARD_FRAMES, CREATURE_STYLES, POKEMON_TYPES } from "./shared/pokemon";

export const NAME_PATTERN = /^[\p{L}\p{N}][\p{L}\p{N}\s'’.-]*$/u;

export const generateRequestSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "El nombre necesita al menos 2 caracteres.")
    .max(32, "El nombre no puede superar los 32 caracteres.")
    .regex(NAME_PATTERN, "Usa solo letras, números, espacios, guiones o apóstrofes.")
    .transform((value) => value.replace(/\s+/g, " ")),
  description: z
    .string()
    .trim()
    .min(8, "Describe tu criatura con al menos 8 caracteres.")
    .max(400, "La descripción no puede superar los 400 caracteres."),
  type: z.enum(POKEMON_TYPES, "Elige un tipo válido."),
  style: z.enum(CREATURE_STYLES, "Elige un estilo válido."),
  frame: z.enum(CARD_FRAMES, "Elige un acabado de carta válido."),
});

export type GenerateRequestInput = z.input<typeof generateRequestSchema>;
export type GenerateRequest = z.output<typeof generateRequestSchema>;

export const creationIdSchema = z
  .string()
  .regex(/^[a-z0-9-]{6,64}$/i, "Identificador no válido.");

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
