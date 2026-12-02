import { z } from 'zod';
import { MomentKindSchema } from '../season/moment';
import { CharacterTagSchema } from '../player/personality';
import { ATTRIBUTE_IDS, type AttributeId } from '../player/attributes';
import {
  AdolescenceSchema,
  EntourageSchema,
  FamilyBackgroundSchema,
  OriginSchema,
} from '../player/player';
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

/** Années d'études : lycée (dont l'année post-bac en prep school) et université (dont l'année « graduate »). */
export const SCHOOL_YEARS = [
  'freshman',
  'sophomore',
  'junior',
  'senior',
  'postgrad',
  'graduate',
  /** Année de la draft, puis années professionnelles. */
  'draft',
  'pro',
  /** Catégories de jeunes en France (saison des 14, 15, 16 et 17 ans). */
  'u15',
  'u16',
  'u17',
  'u18',
] as const;
export const SchoolYearSchema = z.enum(SCHOOL_YEARS);

export const StageSchema = z.enum([
  'summer',
  'preseason',
  'regular_season',
  'postseason',
  'offseason',
  /** Phase de draft : combine, séances d'essai, soirée de draft, Summer League. */
  'combine',
  'workouts',
  'draft_night',
  'summer_league',
]);
export type Stage = z.infer<typeof StageSchema>;

const Range = z.object({ min: z.number().optional(), max: z.number().optional() });

/** Phases de carrière qui ont un calendrier et des événements. */
export const CONTENT_PHASES = [
  'high_school',
  'ncaa',
  'draft',
  'g_league',
  'nba',
  'fr_youth',
  'euro_pro',
] as const;
export const ContentPhaseSchema = z.enum(CONTENT_PHASES);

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
    origin: z.array(OriginSchema).optional(),
    adolescence: z.array(AdolescenceSchema).optional(),
    entourage: z.array(EntourageSchema).optional(),
    attributes: z.partialRecord(AttributeIdSchema, Range).optional(),
    /** Note générale du joueur à son poste. */
    overall: Range.optional(),
    /** Âge du joueur (années révolues). */
    age: Range.optional(),
    /** Saisons NBA terminées. */
    nbaSeasons: Range.optional(),
    /** Part de victoires de la saison en cours (0 à 1, après 4 matchs au moins). */
    winPct: Range.optional(),
    /** Victoires sur les 5 derniers matchs de la saison en cours. */
    recentWins: Range.optional(),
    /** Rôle dans l'équipe pendant la saison. */
    role: z.array(z.enum(['bench', 'rotation', 'starter', 'star'])).optional(),
    /** Niveau de l'université actuelle. */
    collegeTier: z.array(z.enum(['power', 'mid_major', 'low_major', 'd2', 'juco'])).optional(),
    /** Projection à la draft NBA. */
    draft: z.array(z.enum(['lottery', 'first_round', 'second_round', 'undrafted'])).optional(),
    /** Moyenne scolaire (0 à 4). */
    gpa: Range.optional(),
    /** Étoiles du recrutement (0 à 5). */
    stars: Range.optional(),
    /** Nombre d'offres universitaires reçues. */
    offers: Range.optional(),
    schoolType: z.array(z.enum(['national_prep', 'private', 'public'])).optional(),
    /** Argent disponible (dans la monnaie du continent). */
    cash: Range.optional(),
    /** Petit boulot actuel (« none » : aucun). */
    job: z.array(z.enum(['fast_food', 'gym', 'none'])).optional(),
    /** Services auxquels le joueur est abonné. */
    services: z.array(z.enum(['trainer', 'tutor', 'physio'])).optional(),
    status: z.partialRecord(StatusIdSchema, Range).optional(),
    relations: z.partialRecord(RelationIdSchema, Range).optional(),
    /** Nationalité du joueur (code pays). */
    nation: z.array(z.string().length(2)).optional(),
    /** Filière de formation en France. */
    track: z.array(z.enum(['amateur', 'pole', 'academy', 'insep'])).optional(),
    /** Niveau où joue le joueur en Europe (jeunes, amateurs, Espoirs, équipe première). */
    euroLevel: z
      .array(z.enum(['u15', 'u15_elite', 'u18', 'u18_elite', 'nm3', 'nm2', 'espoirs', 'pro']))
      .optional(),
    /** Ligue de l'équipe du joueur en Europe (« fr.betclic », « es.acb »…). */
    league: z.array(z.string()).optional(),
    /** Coupe d'Europe disputée par le club du joueur cette saison (« none » : aucune). */
    cup: z.array(z.enum(['euroleague', 'eurocup', 'bcl', 'fiba_europe_cup', 'none'])).optional(),
    /** Saisons professionnelles terminées en Europe. */
    euroSeasons: Range.optional(),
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
  /** Priorité de la saison : basket, équilibre ou études. */
  z.object({ setFocus: z.enum(['basketball', 'balanced', 'academics']) }).strict(),
  /** Variation de la moyenne scolaire (ex. 0.2). */
  z.object({ gpa: z.number().min(-4).max(4) }).strict(),
  /** Gain ou dépense d'argent, dans la monnaie du continent (dollars ou euros). */
  z.object({ money: z.number().int() }).strict(),
  /** Abonnement à un service payé chaque tour, ou résiliation (« all » : tous). */
  z.object({ subscribe: z.enum(['trainer', 'tutor', 'physio']) }).strict(),
  z.object({ unsubscribe: z.enum(['trainer', 'tutor', 'physio', 'all']) }).strict(),
  /** Prendre ou quitter un petit boulot. */
  z.object({ setJob: z.enum(['fast_food', 'gym', 'none']) }).strict(),
  /** Transfert vers un autre lycée (choisi par le moteur dans la catégorie demandée). */
  z.object({ transferSchool: z.enum(['national_prep', 'powerhouse']) }).strict(),
  /** Cote auprès des équipes NBA avant la draft (combine, entretiens). */
  z.object({ draftStock: z.number() }).strict(),
  /** Appel en NBA : contrat de 10 jours (salaire versé, compteur d'appels). */
  z.object({ callUp: z.literal(true) }).strict(),
  /** Europe : prolongation du contrat en cours (saisons ajoutées, salaire revalorisé de 15 %). */
  z.object({ euroExtension: z.number().int().min(1).max(4) }).strict(),
  /** Prolongation de contrat NBA, en part de la valeur sur le marché (ex. 0.9). */
  z.object({ extension: z.number().min(0.5).max(1.2) }).strict(),
  /** Transfert vers une autre équipe NBA (choisie par le moteur). */
  z.object({ trade: z.literal(true) }).strict(),
  /** Blessure (durée tirée par le moteur selon la gravité). */
  z.object({ injure: z.enum(['minor', 'moderate', 'severe']) }).strict(),
  /** Retour de blessure anticipé (matchs d'absence réduits). */
  z.object({ heal: z.number().int().min(1) }).strict(),
  /** Joue le tournoi international de l'été, avec l'apport du joueur à l'équipe (0 à 4). */
  z.object({ nationalTeam: z.number().min(0).max(4) }).strict(),
  /** Décline la convocation en sélection nationale. */
  z.object({ declineNationalTeam: z.literal(true) }).strict(),
  /** Image auprès des marques (0-100). */
  z.object({ image: z.number().int() }).strict(),
  /** Distinction gagnée pendant un événement (concours de l'All-Star Weekend, Leaders Cup…). */
  z
    .object({
      award: z.enum([
        'dunk_contest',
        'three_point_contest',
        'all_star_mvp',
        'leaders_cup_champion',
      ]),
    })
    .strict(),
  /** Revalorisation du principal contrat de sponsoring (ex. 0.25 = +25 %). */
  z.object({ sponsorRaise: z.number().min(0).max(1) }).strict(),
  /** Changement d'équipementier : contrat repris par une marque rivale, indemnité de rupture. */
  z.object({ sponsorSwitch: z.literal(true) }).strict(),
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
    /** La difficulté s'ajuste au niveau du programme (plus dur dans un grand lycée). */
    vsProgram: z.boolean().optional(),
  })
  .strict();
export type Check = z.infer<typeof CheckSchema>;

export const OptionSchema = z
  .object({
    id: z.enum(['a', 'b', 'c', 'd']),
    /** Si la condition n'est pas remplie, l'option est affichée grisée. */
    requires: ConditionSchema.optional(),
    /** Prix de l'option (dollars ou euros selon le continent) : grisée si le joueur n'a pas assez d'argent, déduit au choix. */
    cost: z.number().int().positive().optional(),
    effects: z.array(EffectSchema).default([]),
    check: CheckSchema.optional(),
    onSuccess: z.array(EffectSchema).default([]),
    onFailure: z.array(EffectSchema).default([]),
    /** Caractère du choix (2.7) : déduit des effets si absent ; « none » : aucune étiquette. */
    character: z.union([CharacterTagSchema, z.literal('none')]).optional(),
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
  'arena',
  'press_room',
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
  'agent',
  'reporter',
]);
export type CastRole = z.infer<typeof CastRoleSchema>;

export const EventSchema = z
  .object({
    id: z.string().regex(/^[a-z0-9_.]+$/),
    /** Phase de l'événement, ou plusieurs phases (sponsors en NBA comme en Europe). */
    phase: z.union([ContentPhaseSchema, z.array(ContentPhaseSchema).min(1)]),
    when: ConditionSchema.default({}),
    weight: z.number().positive().default(10),
    rarity: z.enum(['common', 'uncommon', 'rare', 'legendary']).default('common'),
    /** Événement unique dans une carrière. */
    once: z.boolean().default(false),
    /** Nombre de tours avant de pouvoir réapparaître. */
    cooldown: z.number().int().min(0).default(0),
    /** Événement qui n'apparaît que comme suite d'un autre (followUp). */
    followUpOnly: z.boolean().default(false),
    /**
     * Options générées par le moteur (lycées proposés, offres universitaires) : les options du
     * contenu servent alors de gabarit (identifiants a-d, textes génériques).
     */
    /** Moment décisif (2.8) : tiré à part, au plus un par saison, avec un tableau d'affichage. */
    moment: MomentKindSchema.optional(),
    /** Tableau d'affichage imposé par le texte du moment : écart (nous − eux) et secondes. */
    board: z
      .object({ gap: z.number().int().optional(), seconds: z.number().int().min(0).optional() })
      .strict()
      .optional(),
    dynamic: z
      .enum([
        'school_choice',
        'commitment',
        'transfer_portal',
        'free_agency',
        'sponsor_offer',
        /** France, 14 ans : club de la saison (club de la ville, grand club, Pôle Espoirs, U15 Élite). */
        'youth_club_choice',
        /** France, 15 ans : INSEP, centres de formation, prep school américaine, rester amateur. */
        'academy_offers',
        /** Europe : premier contrat pro, convention stagiaire, bourse NCAA, seniors amateurs. */
        'euro_offers',
        /** Europe : prêt d'un jeune joueur peu utilisé en ÉLITE 2 ou en NM1. */
        'loan_offers',
        /** Vers 21 ans : identité de jeu, trois propositions selon le profil (2.7). */
        'play_style',
        /** Début de carrière : nature du joueur, quatre propositions fixes (2.12). */
        'nature',
      ])
      .optional(),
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
    /**
     * Choix proposés pendant la phase (depuis la 2.6) : chacun fait jouer plusieurs semaines
     * (`turns` reste le nombre de semaines de la phase). Absent : un choix par semaine.
     */
    choices: z.number().int().min(1).optional(),
    /** Phase sautée s'il n'y a aucune vraie décision à prendre (avant-saison, intersaison, été). */
    optional: z.boolean().optional(),
    /**
     * Phase jouée dans le choix précédent (2.13) : les playoffs se jouent avec la saison régulière,
     * et le bilan suit, sauf vraie décision à prendre ou grand soir (voir `spotlight`).
     */
    folded: z.boolean().optional(),
    /**
     * Chance (0 à 1) qu'une phase facultative ou jouée dans le choix précédent garde malgré tout
     * son propre choix (2.13). Pour des playoffs manqués, elle est réduite (×0,4).
     */
    spotlight: z.number().min(0).max(1).optional(),
    /**
     * Semaines jouées d'office en entrant dans la phase, avec le choix précédent : le choix de la
     * saison régulière tombe ainsi en pleine saison, avec un vrai contexte (bilan, forme…).
     */
    lead: z.number().int().min(1).optional(),
  })
  .strict();
export type SeasonStep = z.infer<typeof SeasonStepSchema>;

/** Calendrier d'une phase de carrière : ses années et sa saison type. */
export const PhaseCalendarSchema = z
  .object({
    phase: ContentPhaseSchema,
    /** Libellé de chaque année de la phase (la transition d'une année à l'autre est décidée par le moteur). */
    years: z.array(SchoolYearSchema).min(1),
    season: z.array(SeasonStepSchema).min(1),
  })
  .strict();
export type PhaseCalendar = z.infer<typeof PhaseCalendarSchema>;

export const ContentPackSchema = z.object({
  /** Un calendrier par phase (un objet seul est accepté pour une phase unique). */
  calendar: z.preprocess((v) => (Array.isArray(v) ? v : [v]), z.array(PhaseCalendarSchema).min(1)),
  events: z.array(EventSchema),
});
export type ContentPack = z.infer<typeof ContentPackSchema>;

/** Étape concrète du calendrier : une phase de la saison, pour une année donnée. */
export interface CalendarStep extends SeasonStep {
  phase: PhaseCalendar['phase'];
  schoolYear: z.infer<typeof SchoolYearSchema>;
  /** Rang de l'année (0 = première saison). */
  yearIndex: number;
}
