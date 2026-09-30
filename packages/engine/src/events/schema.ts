import { z } from 'zod';
import { ATTRIBUTE_IDS, type AttributeId } from '../player/attributes';
import { EntourageSchema, FamilyBackgroundSchema, LifestyleSchema } from '../player/player';
import { PositionSchema } from '../player/positions';

const AttributeIdSchema = z.enum(ATTRIBUTE_IDS as [AttributeId, ...AttributeId[]]);

/** Jauges d'état du joueur (0-100). */
export const STATUS_IDS = ['morale', 'fatigue', 'reputation'] as const;
export const StatusIdSchema = z.enum(STATUS_IDS);
export type StatusId = z.infer<typeof StatusIdSchema>;

/** Personnages avec qui le joueur entretient une relation (-100 à +100). */
export const RELATION_IDS = ['coach', 'family', 'teammates', 'teachers', 'mentor'] as const;
export const RelationIdSchema = z.enum(RELATION_IDS);
export type RelationId = z.infer<typeof RelationIdSchema>;

export const SCHOOL_YEARS = ['freshman', 'sophomore', 'junior', 'senior'] as const;
export const SchoolYearSchema = z.enum(SCHOOL_YEARS);

export const StageSchema = z.enum(['summer', 'preseason', 'regular_season', 'postseason']);
export type Stage = z.infer<typeof StageSchema>;

const Range = z.object({ min: z.number().optional(), max: z.number().optional() });

/** Condition d'apparition d'un événement ou de disponibilité d'une option. Tous les critères sont cumulatifs. */
export const ConditionSchema = z
  .object({
    stage: z.array(StageSchema).optional(),
    schoolYear: z.array(SchoolYearSchema).optional(),
    minTurn: z.number().int().optional(),
    flags: z.array(z.string()).optional(),
    notFlags: z.array(z.string()).optional(),
    position: z.array(PositionSchema).optional(),
    background: z.array(FamilyBackgroundSchema).optional(),
    lifestyle: z.array(LifestyleSchema).optional(),
    entourage: z.array(EntourageSchema).optional(),
    attributes: z.partialRecord(AttributeIdSchema, Range).optional(),
    /** Note générale du joueur à son poste. */
    overall: Range.optional(),
    /** Rôle dans l'équipe pendant la saison. */
    role: z.array(z.enum(['bench', 'rotation', 'starter', 'star'])).optional(),
    status: z.partialRecord(StatusIdSchema, Range).optional(),
    relations: z.partialRecord(RelationIdSchema, Range).optional(),
  })
  .strict();
export type Condition = z.infer<typeof ConditionSchema>;

/** Effet d'un choix sur l'état du joueur. */
export const EffectSchema = z.union([
  z.object({ attribute: AttributeIdSchema, delta: z.number().int() }).strict(),
  z.object({ status: StatusIdSchema, delta: z.number().int() }).strict(),
  z.object({ relation: RelationIdSchema, delta: z.number().int() }).strict(),
  z.object({ setFlag: z.string() }).strict(),
  z.object({ clearFlag: z.string() }).strict(),
  /** Programme un événement de suite (arc narratif, conséquence différée). */
  z.object({ followUp: z.string(), inTurns: z.number().int().min(1) }).strict(),
  /** Moment décisif : impose le résultat du match phare de la semaine. */
  z.object({ gameResult: z.enum(['win', 'loss']) }).strict(),
  /** Moment décisif : ajoute des statistiques au match phare. */
  z
    .object({
      gameStat: z.enum(['pts', 'reb', 'ast', 'stl', 'blk', 'tov']),
      delta: z.number().int(),
    })
    .strict(),
]);
export type Effect = z.infer<typeof EffectSchema>;

/** Test de réussite : moyenne pondérée d'attributs comparée à une difficulté (0-99). */
export const CheckSchema = z
  .object({
    attributes: z.partialRecord(AttributeIdSchema, z.number().positive()),
    difficulty: z.number().min(0).max(99),
  })
  .strict();
export type Check = z.infer<typeof CheckSchema>;

export const OptionSchema = z
  .object({
    id: z.enum(['a', 'b', 'c', 'd']),
    /** Si la condition n'est pas remplie, l'option est affichée grisée. */
    requires: ConditionSchema.optional(),
    effects: z.array(EffectSchema).default([]),
    check: CheckSchema.optional(),
    onSuccess: z.array(EffectSchema).default([]),
    onFailure: z.array(EffectSchema).default([]),
  })
  .strict()
  .refine((o) => o.check || (o.onSuccess.length === 0 && o.onFailure.length === 0), {
    message: 'onSuccess / onFailure exigent un test (check)',
  });
export type EventOption = z.infer<typeof OptionSchema>;

export const LocationSchema = z.enum([
  'hs_gym',
  'school',
  'home',
  'street_court',
  'locker_room',
  'coach_office',
  'hospital',
]);

export const CastRoleSchema = z.enum([
  'coach',
  'parent',
  'mother',
  'brother',
  'mentor',
  'teammate',
  'rival',
  'teacher',
  'friend',
  'trainer',
]);
export type CastRole = z.infer<typeof CastRoleSchema>;

export const EventSchema = z
  .object({
    id: z.string().regex(/^[a-z0-9_.]+$/),
    phase: z.enum(['high_school', 'ncaa', 'g_league', 'nba']),
    when: ConditionSchema.default({}),
    weight: z.number().positive().default(10),
    rarity: z.enum(['common', 'uncommon', 'rare', 'legendary']).default('common'),
    /** Événement unique dans une carrière. */
    once: z.boolean().default(false),
    /** Nombre de tours avant de pouvoir réapparaître. */
    cooldown: z.number().int().min(0).default(0),
    /** Événement qui n'apparaît que comme suite d'un autre (followUp). */
    followUpOnly: z.boolean().default(false),
    scene: z
      .object({
        location: LocationSchema,
        /** Le personnage affiché à côté du joueur (un seul, comme dans la vidéo de référence). */
        with: CastRoleSchema.optional(),
        mood: z.enum(['calm', 'tense', 'fun', 'sad', 'celebration']).default('calm'),
      })
      .strict(),
    options: z.array(OptionSchema).min(2).max(4),
  })
  .strict();
export type GameEvent = z.infer<typeof EventSchema>;

const MonthDay = z.string().regex(/^\d{2}-\d{2}$/);

/** Une phase de la saison type : présaison, saison régulière, playoffs, été. */
export const SeasonStepSchema = z
  .object({
    stage: StageSchema,
    turns: z.number().int().min(1),
    /** Dates de début et de fin de la phase (MM-JJ). */
    from: MonthDay,
    to: MonthDay,
    /** Matchs de saison régulière joués pendant la phase (répartis sur ses tours). */
    games: z.number().int().min(0).optional(),
  })
  .strict();
export type SeasonStep = z.infer<typeof SeasonStepSchema>;

export const CalendarSchema = z
  .object({
    phase: z.enum(['high_school', 'ncaa', 'g_league', 'nba']),
    /** Années scolaires jouables dans cette version du contenu. */
    years: z.array(SchoolYearSchema).min(1),
    season: z.array(SeasonStepSchema).min(1),
  })
  .strict();

export const ContentPackSchema = z.object({
  calendar: CalendarSchema,
  events: z.array(EventSchema),
});
export type ContentPack = z.infer<typeof ContentPackSchema>;

/** Étape concrète du calendrier : une phase d'une année donnée. */
export interface CalendarStep extends SeasonStep {
  phase: ContentPack['calendar']['phase'];
  schoolYear: z.infer<typeof SchoolYearSchema>;
  /** Rang de l'année (0 = première saison). */
  yearIndex: number;
}
