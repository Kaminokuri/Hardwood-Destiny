import { z } from 'zod';
import { AttributesSchema } from './attributes';
import { BodySchema, GeneticsSchema } from './growth';
import { PositionSchema } from './positions';

export const FamilyBackgroundSchema = z.enum(['modest', 'middle', 'wealthy']);
export type FamilyBackground = z.infer<typeof FamilyBackgroundSchema>;

export const HandSchema = z.enum(['right', 'left']);

const NameSchema = z
  .string()
  .trim()
  .min(1)
  .max(20)
  .regex(/^[\p{L}][\p{L}' -]*$/u, 'Lettres, espaces, apostrophes et tirets uniquement');

/** Ce que le joueur choisit à la création. */
export const PlayerSetupSchema = z.object({
  firstName: NameSchema,
  lastName: NameSchema,
  position: PositionSchema,
  homeState: z.string().regex(/^[A-Z]{2}$/),
  background: FamilyBackgroundSchema,
  hand: HandSchema,
});
export type PlayerSetup = z.infer<typeof PlayerSetupSchema>;

export const PlayerSchema = z.object({
  identity: z.object({
    firstName: z.string(),
    lastName: z.string(),
    sex: z.enum(['male']), // 'female' prévu (WNBA)
    nationality: z.string().length(2),
    homeState: z.string(),
    birthDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    hand: HandSchema,
    background: FamilyBackgroundSchema,
  }),
  position: z.object({ primary: PositionSchema, secondary: PositionSchema.optional() }),
  body: BodySchema,
  attributes: AttributesSchema,
  hidden: z.object({
    genetics: GeneticsSchema,
    /** Plafond de progression (0-99). */
    potential: z.number().int().min(0).max(99),
    injuryProneness: z.number().min(0).max(1),
    clutchGene: z.number().min(0).max(1),
  }),
});
export type Player = z.infer<typeof PlayerSchema>;
