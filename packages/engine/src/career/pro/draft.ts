import type { GameState } from '../../core/state';
import { balance } from '@hd/data';
import { overallRating } from '../../player/overall';
import { totals } from '../../season/season';

export type DraftProjection = 'lottery' | 'first_round' | 'second_round' | 'undrafted';

/**
 * Projection NBA : note générale, jeunesse (les recruteurs NBA misent sur le potentiel),
 * production de la dernière saison, exposition du programme et réputation.
 */
export function draftScore(state: GameState, age: number): number {
  const overall = overallRating(state.player.attributes, state.player.position.primary);
  const youth = Math.max(0, 22 - age) * 2;
  const last =
    state.season && state.season.games.length > 0
      ? totals(state.season.games)
      : state.career.seasons[state.career.seasons.length - 1]?.totals;
  const ppg = last && last.games > 0 ? last.pts / last.games : 0;
  const production = Math.max(0, Math.min(6, (ppg - 8) / 2.5));
  // Exposition : le programme universitaire, ou le niveau du club européen (EuroLeague en tête).
  const cup = state.europe && state.world ? state.world.cups[state.europe.clubId] : undefined;
  const european =
    state.phase === 'euro_pro' || state.flags.includes('from_europe')
      ? (cup === 'euroleague'
          ? balance.france.draftExposure * 2
          : cup
            ? balance.france.draftExposure
            : 0) +
        (state.flags.includes('ngt_star') ? balance.france.draftExposure : 0) +
        (state.flags.includes('joined_insep') ? 1 : 0)
      : undefined;
  const exposure = european ?? (state.college ? (state.college.profile.exposure - 60) / 10 : 0);
  const reputation = state.status.reputation / 20;
  return Math.round((overall + youth + production + exposure + reputation) * 10) / 10;
}

/** Seuils calés par simulation : ~2,5 % de loterie, ~6 % de premier tour, ~13 % de second tour. */
export function draftProjection(score: number): DraftProjection {
  const { lottery, firstRound, secondRound } = balance.draft;
  if (score >= lottery) return 'lottery';
  if (score >= firstRound) return 'first_round';
  if (score >= secondRound) return 'second_round';
  return 'undrafted';
}

/**
 * Rang du joueur sur les « big boards » des équipes : 90 points ≈ 14e (fin de la loterie),
 * 86 ≈ 30e (fin du 1er tour), 81 ≈ 60e (dernier choix). Au-delà : non drafté.
 */
const BOARD: [score: number, rank: number][] = [
  [balance.draft.lottery + 10, 1],
  [balance.draft.lottery + 6, 4],
  [balance.draft.lottery, 14],
  [balance.draft.firstRound, 30],
  [balance.draft.secondRound, 60],
];

export function boardRank(score: number): number {
  if (score >= BOARD[0]![0]) return 1;
  for (let i = 1; i < BOARD.length; i++) {
    const [s1, r1] = BOARD[i]!;
    const [s0, r0] = BOARD[i - 1]!;
    if (score >= s1) return r0 + ((r1 - r0) * (s0 - score)) / (s0 - s1);
  }
  return 61 + (BOARD[BOARD.length - 1]![0] - score) * 3;
}
