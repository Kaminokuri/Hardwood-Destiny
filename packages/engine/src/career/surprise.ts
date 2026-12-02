import { Rng } from '../core/rng';
import type { GameState } from '../core/state';
import { storyTurn } from '../events/conditions';

/** Probabilité de l'offre surprise des recruteurs à la création (grand programme qui veut le joueur). */
export const SURPRISE_CHANCE = 0.1;

/**
 * Offre surprise du premier choix (lycée ou club des 14 ans) : un grand programme qui aurait dû
 * rester hors de portée veut le joueur quand même. Tirage à part, stable pour une graine donnée.
 */
export function luckySurprise(state: GameState): boolean {
  return (
    storyTurn(state) === 0 && Rng.fromSeed(`${state.rng.seed}:surprise`).chance(SURPRISE_CHANCE)
  );
}
