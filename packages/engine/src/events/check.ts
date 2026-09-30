import type { GameState } from '../core/state';
import type { Check } from './schema';

/** Écart de points pour passer de 50 % à ~73 % de réussite. */
const SPREAD = 6;
export const MIN_CHANCE = 0.05;
export const MAX_CHANCE = 0.95;

/**
 * Probabilité de réussite : moyenne pondérée des attributs face à la difficulté (courbe logistique),
 * ajustée par le moral (+/- 10 %) et la fatigue (jusqu'à -20 %).
 */
export function successChance(state: GameState, check: Check): number {
  const weights = Object.entries(check.attributes) as [
    keyof GameState['player']['attributes'],
    number,
  ][];
  const total = weights.reduce((sum, [, w]) => sum + w, 0);
  const score = weights.reduce((sum, [id, w]) => sum + state.player.attributes[id] * w, 0) / total;
  // Dans un grand programme, tout est plus dur (essais, concurrence) : +15 environ en prep school.
  const difficulty =
    check.difficulty +
    (check.vsProgram && state.school ? (state.school.profile.level - 50) / 3 : 0);
  const base = 1 / (1 + Math.exp(-(score - difficulty) / SPREAD));
  const morale = (state.status.morale - 50) / 500;
  const fatigue = -state.status.fatigue / 500;
  return Math.min(MAX_CHANCE, Math.max(MIN_CHANCE, base + morale + fatigue));
}
