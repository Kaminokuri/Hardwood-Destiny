import type { GameState } from '../core/state';
import { overallRating } from '../player/overall';
import { totals } from '../season/season';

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
  const exposure = state.college ? (state.college.profile.exposure - 60) / 10 : 0;
  const reputation = state.status.reputation / 20;
  return Math.round((overall + youth + production + exposure + reputation) * 10) / 10;
}

/** Seuils calés par simulation : ~2,5 % de loterie, ~6 % de premier tour, ~13 % de second tour. */
export function draftProjection(score: number): DraftProjection {
  if (score >= 86) return 'lottery';
  if (score >= 82) return 'first_round';
  if (score >= 77) return 'second_round';
  return 'undrafted';
}
