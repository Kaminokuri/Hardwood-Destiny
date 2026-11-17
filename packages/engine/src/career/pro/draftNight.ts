import { teams } from '@hd/data';
import type { Rng } from '../../core/rng';
import type { GameState } from '../../core/state';
import { exactAgeOn } from '../../core/date';
import { boardRank, draftScore } from './draft';
import type { DraftResult } from './pro';

/** Ordre de la draft : les 30 équipes NBA, avec une part de hasard (loterie pour les 14 premières). */
function draftOrder(rng: Rng): string[] {
  const pool = teams.filter((t) => t.level === 'nba').map((t) => ({ id: t.id, key: rng.float() }));
  return pool.sort((a, b) => a.key - b.key).map((t) => t.id);
}

/**
 * Soirée de draft : la cote du joueur (projection + combine + entretiens), un peu d'aléa sur les
 * préférences des équipes, puis l'équipe qui détient le choix. Au-delà du 60e : non drafté.
 */
export function runDraft(state: GameState, rng: Rng): DraftResult | undefined {
  const date = state.clock.date ?? `${state.clock.season.slice(0, 4)}-06-25`;
  const age = exactAgeOn(state.player.identity.birthDate, date);
  const score = draftScore(state, age) + state.pro.draftStock;
  const pick = Math.max(1, Math.round(boardRank(score) + rng.normal(0, 3)));
  if (pick > 60) return undefined;
  const order = draftOrder(rng);
  return {
    season: state.clock.season,
    round: pick <= 30 ? 1 : 2,
    pick,
    teamId: order[(pick - 1) % 30]!,
  };
}
