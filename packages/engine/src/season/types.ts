import { z } from 'zod';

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
  /** Ville de l'adversaire (son lycée porte son nom en attendant la base des lycées). */
  opponentCityId: z.string(),
  opponentRating: z.number(),
  teamPts: Count,
  oppPts: Count,
  win: z.boolean(),
  line: StatLineSchema,
  /** Match décidé par un moment décisif. */
  featured: z.boolean().optional(),
  /** Tour de playoffs (1 = premier tour). */
  playoffRound: z.number().int().min(1).optional(),
});
export type GameRecord = z.infer<typeof GameRecordSchema>;

export const PLAYOFF_ROUNDS = 4;

/** Saison en cours. */
export const SeasonStateSchema = z.object({
  level: TeamLevelSchema,
  /** Force de l'équipe (échelle des attributs, 0-99). */
  teamRating: z.number(),
  /** Niveau moyen de l'effectif, pour situer le joueur. */
  rosterRating: z.number(),
  role: RoleSchema,
  schedule: z.array(z.object({ opponentCityId: z.string(), opponentRating: z.number() })),
  games: z.array(GameRecordSchema),
  playoffs: z
    .object({
      qualified: z.boolean(),
      roundReached: z.number().int().min(0),
      champion: z.boolean(),
    })
    .optional(),
});
export type SeasonState = z.infer<typeof SeasonStateSchema>;

/** Bilan d'une saison terminée. */
export const SeasonRecordSchema = z.object({
  season: z.string(),
  schoolYear: z.string(),
  level: TeamLevelSchema,
  role: RoleSchema,
  wins: Count,
  losses: Count,
  totals: StatLineSchema,
  playoffs: z.object({
    qualified: z.boolean(),
    roundReached: z.number().int().min(0),
    champion: z.boolean(),
  }),
});
export type SeasonRecord = z.infer<typeof SeasonRecordSchema>;
