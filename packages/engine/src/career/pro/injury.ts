import type { Rng } from '../../core/rng';
import { traitInjuryFactor } from '../../player/traits';
import type { Change, GameState } from '../../core/state';
import { clampRating } from '../../player/attributes';

export type InjurySeverity = 'minor' | 'moderate' | 'severe';

/** Matchs d'absence selon la gravité. */
const GAMES: Record<InjurySeverity, [number, number]> = {
  minor: [2, 8],
  moderate: [10, 25],
  severe: [40, 82],
};

/** Blesse le joueur : une blessure grave laisse des séquelles physiques. */
export function inflictInjury(
  state: GameState,
  rng: Rng,
  severity: InjurySeverity,
): { severity: InjurySeverity; games: number; changes: Change[] } {
  const games = rng.int(...GAMES[severity]);
  const changes: Change[] = [];
  if (severity === 'severe') {
    for (const id of ['speed', 'acceleration', 'vertical'] as const) {
      const before = state.player.attributes[id];
      state.player.attributes[id] = clampRating(before - rng.int(2, 5));
      changes.push({ kind: 'attribute', id, delta: state.player.attributes[id] - before });
    }
    state.player.hidden.injuryProneness = Math.min(1, state.player.hidden.injuryProneness + 0.05);
  }
  // Blessure longue : comptée pour les traits Fragile et Increvable.
  if (severity !== 'minor') {
    state.personality.injuries = [
      ...(state.personality.injuries ?? []),
      state.career.seasons.length,
    ];
  }
  const current = state.pro.injury?.gamesLeft ?? 0;
  state.pro.injury = { severity, gamesLeft: Math.max(current, games) };
  if (!state.flags.includes('injured')) state.flags.push('injured');
  return { severity, games, changes };
}

/**
 * Risque de blessure pendant une semaine de matchs chez les pros : prédisposition cachée,
 * fatigue et âge ; le kiné réduit le risque.
 */
export function rollInjury(state: GameState, rng: Rng, age: number) {
  if (isInjured(state)) return undefined;
  const p =
    0.02 +
    state.player.hidden.injuryProneness * 0.08 +
    state.status.fatigue / 1000 +
    Math.max(0, age - 29) * 0.006 -
    (state.finances.services.includes('physio') ? 0.015 : 0);
  if (!rng.chance(Math.max(0.005, p) * traitInjuryFactor(state))) return undefined;
  const roll = rng.float();
  return inflictInjury(state, rng, roll < 0.72 ? 'minor' : roll < 0.95 ? 'moderate' : 'severe');
}

export function isInjured(state: GameState): boolean {
  return (state.pro.injury?.gamesLeft ?? 0) > 0;
}

/** Un match passe : la blessure guérit peu à peu. */
export function passInjuryGame(state: GameState): void {
  const injury = state.pro.injury;
  if (!injury) return;
  injury.gamesLeft = Math.max(0, injury.gamesLeft - 1);
  if (injury.gamesLeft === 0) healInjury(state);
}

export function healInjury(state: GameState): void {
  delete state.pro.injury;
  state.flags = state.flags.filter((f) => f !== 'injured');
}
