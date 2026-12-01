import { z } from 'zod';
import type { Rng } from '../core/rng';
import type { GameState } from '../core/state';
import type { GameRecord } from './types';

/**
 * Moments décisifs (depuis la 2.8) : au plus un par saison, en plus des choix habituels. Une
 * dernière possession, des lancers francs ou un stop défensif, sur une carte à part, avec le
 * tableau d'affichage. L'issue décide du match.
 */
export const MOMENT_KINDS = ['last_shot', 'free_throws', 'defense'] as const;
export const MomentKindSchema = z.enum(MOMENT_KINDS);
export type MomentKind = z.infer<typeof MomentKindSchema>;

/** Chance qu'une saison ait son moment décisif. */
export const MOMENT_CHANCE = 0.65;
/** En saison régulière, chance que le moment tombe tout de suite (sinon : en playoffs). */
export const MOMENT_NOW = 0.6;

/** Tableau d'affichage du moment : score, secondes restantes, enjeu. */
export const MomentBoardSchema = z.object({
  kind: MomentKindSchema,
  team: z.number().int().min(0),
  opponent: z.number().int().min(0),
  seconds: z.number().int().min(0),
  stakes: z.enum(['season', 'playoffs']),
});
export type MomentBoard = z.infer<typeof MomentBoardSchema>;

/** Score moyen d'une équipe selon le niveau (lycée, université, pros). */
function baseScore(state: GameState): number {
  if (state.phase === 'high_school' || state.phase === 'fr_youth') return 52;
  if (state.phase === 'ncaa') return 68;
  if (state.phase === 'euro_pro') return 78;
  return 106;
}

/** Score crédible pour le moment : mené ou à égalité (tir, lancers), devant d'un ou deux (défense). */
export function momentBoard(
  state: GameState,
  rng: Rng,
  kind: MomentKind,
  stage: string,
  /** Écart et temps imposés par le texte de l'événement (« un point de retard, huit secondes »). */
  preset?: { gap?: number | undefined; seconds?: number | undefined },
): MomentBoard {
  const opponent = baseScore(state) + rng.int(-6, 6);
  const gap =
    preset?.gap ??
    (kind === 'defense' ? rng.int(1, 2) : kind === 'free_throws' ? 0 : -rng.int(0, 2));
  const team = opponent + gap;
  const seconds =
    preset?.seconds ??
    (kind === 'free_throws' ? rng.int(1, 4) : kind === 'defense' ? rng.int(5, 12) : rng.int(3, 9));
  return {
    kind,
    team,
    opponent,
    seconds,
    stakes: stage === 'postseason' ? 'playoffs' : 'season',
  };
}

/**
 * Score final du match décidé par le moment, à partir du tableau d'affichage : un panier à deux ou
 * trois points, deux lancers, ou un stop qui préserve l'avance (et l'inverse en cas d'échec).
 */
export function settleMomentScore(game: GameRecord, board: MomentBoard): void {
  let team = board.team;
  let opponent = board.opponent;
  if (game.win) {
    if (board.kind === 'last_shot') team += board.team < board.opponent - 1 ? 3 : 2;
    else if (board.kind === 'free_throws') team += 2;
    if (team <= opponent) team = opponent + 1;
  } else {
    if (board.kind === 'free_throws') team += 1;
    else if (board.kind === 'defense') opponent += board.team - board.opponent >= 2 ? 3 : 2;
    if (opponent <= team) opponent = team + 1;
  }
  game.teamPts = team;
  game.oppPts = opponent;
  // Les points du joueur ne dépassent pas ceux de son équipe.
  if (game.line.pts > team) game.line = { ...game.line, pts: team };
}
