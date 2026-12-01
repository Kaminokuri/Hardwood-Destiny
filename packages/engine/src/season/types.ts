import { z } from 'zod';
import { ObjectiveSchema } from './objectives';
import { CupResultSchema } from '../career/europe/europeSeason';

export const RoleSchema = z.enum(['bench', 'rotation', 'starter', 'star']);
export type Role = z.infer<typeof RoleSchema>;

export const TeamLevelSchema = z.enum(['varsity', 'jv']);
export type TeamLevel = z.infer<typeof TeamLevelSchema>;

const Count = z.number().int().min(0);

/** Feuille de stats d'un match (ou cumul d'une saison). */
export const StatLineSchema = z.object({
  games: Count,
  min: Count,
  pts: Count,
  fgm: Count,
  fga: Count,
  tpm: Count,
  tpa: Count,
  ftm: Count,
  fta: Count,
  reb: Count,
  ast: Count,
  stl: Count,
  blk: Count,
  tov: Count,
});
export type StatLine = z.infer<typeof StatLineSchema>;

export const EMPTY_LINE: StatLine = {
  games: 0,
  min: 0,
  pts: 0,
  fgm: 0,
  fga: 0,
  tpm: 0,
  tpa: 0,
  ftm: 0,
  fta: 0,
  reb: 0,
  ast: 0,
  stl: 0,
  blk: 0,
  tov: 0,
};

export function addLines(a: StatLine, b: StatLine): StatLine {
  const sum = { ...a };
  for (const key of Object.keys(sum) as (keyof StatLine)[]) sum[key] = a[key] + b[key];
  return sum;
}

export const GameRecordSchema = z.object({
  /** Adversaire : un lycée réel (« hs.… ») ou le lycée d'une ville (identifiant de ville). */
  opponentId: z.string(),
  opponentRating: z.number(),
  teamPts: Count,
  oppPts: Count,
  win: z.boolean(),
  line: StatLineSchema,
  /** Match décidé par un moment décisif. */
  featured: z.boolean().optional(),
  /** Tour de playoffs (1 = premier tour). */
  playoffRound: z.number().int().min(1).optional(),
  /** Match de tournoi de conférence (hors bilan de saison régulière). */
  conferenceTournament: z.boolean().optional(),
});
export type GameRecord = z.infer<typeof GameRecordSchema>;

/** Tours de playoffs d'État au lycée. */
export const PLAYOFF_ROUNDS = 4;
/** Tours du tournoi NCAA (64 équipes → titre). */
export const NCAA_ROUNDS = 6;
/** Tours des playoffs NBA (séries au meilleur des 7 matchs). */
export const NBA_ROUNDS = 4;

/** Bilan enrichi (2.8) : courses aux récompenses, reste du monde, autour du joueur. */
export const RaceSchema = z.object({ award: z.string(), rank: z.number().int().min(1) });
export type Race = z.infer<typeof RaceSchema>;

const NameSchema = z.object({ firstName: z.string(), lastName: z.string() });

export const SeasonWorldSchema = z.object({
  /** Champion de la ligue (équipe) ; absent si c'est l'équipe du joueur. */
  champion: z.string().optional(),
  /** MVP de la ligue : le joueur lui-même, ou un nom généré et son équipe. */
  mvp: z
    .union([z.object({ player: z.literal(true) }), NameSchema.extend({ teamId: z.string() })])
    .optional(),
});
export type SeasonWorld = z.infer<typeof SeasonWorldSchema>;

export const AroundSchema = z.object({
  coach: z.number(),
  teammates: z.number(),
  family: z.number(),
  discipline: z.number(),
});
export type Around = z.infer<typeof AroundSchema>;

/** Valeurs de début de saison, pour mesurer ce qui a bougé autour du joueur. */

/** Saison en cours. */
export const SeasonStateSchema = z.object({
  level: TeamLevelSchema,
  /** Force de l'équipe (échelle des attributs, 0-99). */
  teamRating: z.number(),
  /** Niveau moyen de l'effectif, pour situer le joueur. */
  rosterRating: z.number(),
  role: RoleSchema,
  schedule: z.array(z.object({ opponentId: z.string(), opponentRating: z.number() })),
  games: z.array(GameRecordSchema),
  playoffs: z
    .object({
      qualified: z.boolean(),
      roundReached: z.number().int().min(0),
      champion: z.boolean(),
    })
    .optional(),
  /** Distinctions obtenues en cours de saison (All-Star). */
  awards: z.array(z.string()).optional(),
  /** Objectif de la saison fixé par le coach. */
  objective: ObjectiveSchema.optional(),
  /** Valeurs de début de saison (2.8) : relations et discipline, pour « Autour de toi ». */
  start: AroundSchema.optional(),
  /** Moment décisif de la saison (2.8) : à venir, repoussé aux playoffs, ou joué. */
  moment: z.enum(['due', 'later', 'done']).optional(),
  /** Europe : ligue de l'équipe (« fr.u18_elite », « fr.betclic »…). */
  league: z.string().optional(),
  /** Europe : rang final de la saison régulière. */
  rank: z.number().int().min(1).optional(),
});
export type SeasonState = z.infer<typeof SeasonStateSchema>;

/** Bilan d'une saison terminée. */
export const SeasonRecordSchema = z.object({
  season: z.string(),
  schoolYear: z.string(),
  /** Phase de carrière (lycée par défaut, pour les saisons enregistrées avant la 0.8). */
  phase: z.enum(['high_school', 'ncaa', 'g_league', 'nba', 'fr_youth', 'euro_pro']).optional(),
  /**
   * Équipe : université (« ncaa.duke »…), équipe de G League (« gl.… »), NBA, club européen
   * (« eu.… ») ou club amateur (« am.<ville> »).
   */
  teamId: z.string().optional(),
  /** Europe : ligue de la saison (« fr.u18_elite », « fr.betclic »…). */
  league: z.string().optional(),
  /** Europe : rang final de la saison régulière. */
  rank: z.number().int().min(1).optional(),
  /** Valeur marchande estimée en fin de saison (depuis la 2.5 ; monnaie des finances). */
  value: z.number().int().min(0).optional(),
  /** Europe : parcours en coupe d'Europe, et statistiques du joueur (depuis la 2.1). */
  cup: CupResultSchema.extend({ line: StatLineSchema.optional() }).optional(),
  /** Lycée de la saison (les lycées locaux n'ont pas d'identifiant dans le pack de noms). */
  school: z
    .object({ id: z.string(), kind: z.enum(['real', 'local']), cityId: z.string().optional() })
    .optional(),
  /** Saison passée sans jouer (redshirt). */
  redshirt: z.boolean().optional(),
  /** Champion du tournoi de conférence. */
  conferenceChampion: z.boolean().optional(),
  level: TeamLevelSchema,
  role: RoleSchema,
  wins: Count,
  losses: Count,
  /** Cumul des matchs (en NBA : saison régulière seule, les playoffs à part). */
  totals: StatLineSchema,
  playoffTotals: StatLineSchema.optional(),
  /** Distinctions de la saison (All-Star, MVP, titre…). */
  awards: z.array(z.string()).optional(),
  /** Objectif du coach et résultat. */
  objective: ObjectiveSchema.extend({ met: z.boolean() }).optional(),
  /** Rang dans les courses aux récompenses (2.8). */
  races: z.array(RaceSchema).optional(),
  /** Reste du monde : champion et MVP de la ligue (2.8). */
  world: SeasonWorldSchema.optional(),
  /** Ce qui a bougé autour du joueur pendant la saison (2.8). */
  around: AroundSchema.optional(),
  playoffs: z.object({
    qualified: z.boolean(),
    roundReached: z.number().int().min(0),
    champion: z.boolean(),
  }),
});
export type SeasonRecord = z.infer<typeof SeasonRecordSchema>;
