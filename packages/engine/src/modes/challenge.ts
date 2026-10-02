import { z } from 'zod';

/** Objectifs possibles du Défi du jour, mesurés en fin de carrière. */
export const CHALLENGE_KINDS = ['career_points', 'honours', 'badges', 'nba_seasons'] as const;
export type ChallengeKind = (typeof CHALLENGE_KINDS)[number];

export const ChallengeSchema = z.object({
  kind: z.literal('daily'),
  /** Jour du défi (AAAA-MM-JJ). */
  date: z.string(),
  objective: z.enum(CHALLENGE_KINDS),
});
export type Challenge = z.infer<typeof ChallengeSchema>;
