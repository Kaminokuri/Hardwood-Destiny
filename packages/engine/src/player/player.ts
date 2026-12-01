import { z } from 'zod';
import { AttributesSchema } from './attributes';
import { BodySchema, GeneticsSchema } from './growth';
import { PositionSchema } from './positions';

/** Milieu social de la famille : tiré selon le parcours d'origine (argent de départ, frais de scolarité). */
export const FamilyBackgroundSchema = z.enum(['modest', 'middle', 'wealthy']);
export type FamilyBackground = z.infer<typeof FamilyBackgroundSchema>;

/** Parcours d'origine (étape « Origine ») : ce qui a forgé le joueur avant ses 14 ans. */
export const OriginSchema = z.enum([
  'academy',
  'pro_parent',
  'playground',
  'other_sport',
  'late_bloomer',
]);
export type Origin = z.infer<typeof OriginSchema>;

/** Mode de vie de l'adolescent (étape « Adolescence ») : discipline contre plaisir. */
export const AdolescenceSchema = z.enum(['pro_hygiene', 'balanced', 'good_life']);
export type Adolescence = z.infer<typeof AdolescenceSchema>;

/** Qui gère les intérêts du joueur (étape « Entourage »), avec des suites toute la carrière. */
export const EntourageSchema = z.enum(['family', 'agent', 'crew']);
export type Entourage = z.infer<typeof EntourageSchema>;

/** Rêve de gosse (étape « Rêve ») : accompli, il rapporte sa mise ; inachevé, il la coûte. */
export const DreamSchema = z.enum([
  'nba',
  'family',
  'national_team',
  'national_medal',
  'all_star',
  'nba_ring',
  'euroleague',
  'fr_champion',
  'mvp',
]);
export type Dream = z.infer<typeof DreamSchema>;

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
  origin: OriginSchema,
  adolescence: AdolescenceSchema,
  entourage: EntourageSchema,
  /** Toujours choisi à la création ; absent pour rejouer le défi d'une carrière d'avant la 2.4. */
  dream: DreamSchema.optional(),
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
    origin: OriginSchema,
    adolescence: AdolescenceSchema,
    entourage: EntourageSchema,
    /** Absent pour une carrière commencée avant la 2.4. */
    dream: DreamSchema.optional(),
  }),
  position: z.object({ primary: PositionSchema, secondary: PositionSchema.optional() }),
  body: BodySchema,
  attributes: AttributesSchema,
  hidden: z.object({
    genetics: GeneticsSchema,
    /** Plafond de progression (0-99). */
    potential: z.number().min(0).max(99),
    injuryProneness: z.number().min(0).max(1),
    clutchGene: z.number().min(0).max(1),
  }),
});
export type Player = z.infer<typeof PlayerSchema>;
