import { z } from 'zod';
import { PlayerSchema } from '../player/player';

/** Version du format de l'état. À incrémenter (avec une migration) à chaque changement incompatible. */
export const SCHEMA_VERSION = 2;

export const CareerPhaseSchema = z.enum(['high_school', 'ncaa', 'g_league', 'nba', 'retired']);
export type CareerPhase = z.infer<typeof CareerPhaseSchema>;

const Uint32 = z.number().int().min(0).max(0xffffffff);

export const GameStateSchema = z.object({
  meta: z.object({
    gameVersion: z.string(),
    schemaVersion: z.literal(SCHEMA_VERSION),
    createdAt: z.string(),
    mode: z.literal('ironman'),
  }),
  rng: z.object({
    seed: z.string(),
    state: z.tuple([Uint32, Uint32, Uint32, Uint32]),
  }),
  clock: z.object({
    /** Saison au format « 2026-27 ». */
    season: z.string().regex(/^\d{4}-\d{2}$/),
    turnNumber: z.number().int().min(0),
  }),
  phase: CareerPhaseSchema,
  player: PlayerSchema,
});
export type GameState = z.infer<typeof GameStateSchema>;
