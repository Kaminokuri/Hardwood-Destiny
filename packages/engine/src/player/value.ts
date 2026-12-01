import { ageOn, seasonStartDate } from '../core/date';
import type { GameState } from '../core/state';
import { overallRating } from './overall';

/**
 * Valeur marchande estimée du joueur (monnaie de ses finances) : croît vite avec la note, profite
 * de la jeunesse et de la réputation, décline après 27 ans. Indicatif (aucun effet sur le jeu) :
 * c'est la courbe de la carte joueur.
 */
export function playerValue(state: GameState): number {
  const { attributes, position, identity, hidden } = state.player;
  const overall = overallRating(attributes, position.primary);
  const age = ageOn(identity.birthDate, state.clock.date ?? seasonStartDate(state.clock.season));
  // Jeune : la marge de progression (potentiel) se paie ; après 27 ans, la valeur décroît.
  const headroom = Math.max(0, hidden.potential - overall);
  const ageFactor =
    age <= 22
      ? 1 + Math.min(0.6, (headroom / 100) * (23 - age) * 0.6)
      : age <= 27
        ? 1
        : 0.86 ** (age - 27);
  const reputation = 0.8 + Math.min(100, Math.max(0, state.status.reputation)) / 250;
  const raw = 250_000 * 1.14 ** (overall - 50) * ageFactor * reputation;
  // Trois chiffres significatifs (« 4,6 M », « 950 k »).
  const magnitude = 10 ** Math.max(0, Math.floor(Math.log10(Math.max(1, raw))) - 2);
  return Math.round(raw / magnitude) * magnitude;
}
