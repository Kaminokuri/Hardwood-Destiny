import { z } from 'zod';
import { AttributesSchema } from './attributes';
import { BodySchema, GeneticsSchema } from './growth';
import { PositionSchema } from './positions';

/** Milieu social (étape « Origine »). */
export const FamilyBackgroundSchema = z.enum(['modest', 'middle', 'wealthy']);
export type FamilyBackground = z.infer<typeof FamilyBackgroundSchema>;

/** Personnalité du jeune joueur (étape « Style de vie »). */
export const LifestyleSchema = z.enum([
  'gym_rat',
  'streetballer',
  'student',
  'showman',
  'carefree',
]);
export type Lifestyle = z.infer<typeof LifestyleSchema>;

/** Cercle proche (étape « Entourage »). */
export const EntourageSchema = z.enum([
  'involved_parents',
  'single_mother',
  'former_player_brother',
  'aau_mentor',
  'distant_family',
]);
export type Entourage = z.infer<typeof EntourageSchema>;

export const HandSchema = z.enum(['right', 'left']);

const NameSchema = z
  .string()
  .trim()
  .min(1)
  .max(20)
  .regex(/^[\p{L}][\p{L}' -]*$/u, 'Lettres, espaces, apostrophes et tirets uniquement');

const BirthPlaceSchema = z.object({ region: z.string().min(1), cityId: z.string().min(1) });

/** Ce que l'assistant de création transmet au moteur. */
export const PlayerSetupSchema = z.object({
  nationality: z.string().length(2),
  position: PositionSchema,
  background: FamilyBackgroundSchema,
  lifestyle: LifestyleSchema,
  entourage: EntourageSchema,
  /** Identité générée (voir `rollIdentity`). */
  identity: z.object({
    firstName: NameSchema,
    lastName: NameSchema,
    birthPlace: BirthPlaceSchema,
    hand: HandSchema,
  }),
});
export type PlayerSetup = z.infer<typeof PlayerSetupSchema>;

export const PlayerSchema = z.object({
  identity: z.object({
    firstName: z.string(),
    lastName: z.string(),
    sex: z.enum(['male']), // 'female' prévu (WNBA)
    nationality: z.string().length(2),
    birthDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    birthPlace: BirthPlaceSchema,
    /** Région où le joueur grandit et joue au lycée (pour l'instant : sa région de naissance). */
    homeRegion: z.string(),
    hand: HandSchema,
    background: FamilyBackgroundSchema,
    lifestyle: LifestyleSchema,
    entourage: EntourageSchema,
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
