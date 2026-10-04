import { balance } from '@hd/data';
import type { CareerPhase, GameState } from './state';

/** Monnaies du jeu : dollars aux États-Unis, euros en Europe. */
export type Currency = 'USD' | 'EUR';

/** Nations dont la carrière commence dans la filière française (club, pôle, centre de formation). */
const EUROPEAN_PATHWAY = new Set(['FR']);

/** Phases jouées en Europe (salaires en euros, clubs européens). */
const EUROPEAN_PHASES = new Set<CareerPhase>(['fr_youth', 'euro_pro', 'overseas']);
/** Phases jouées aux États-Unis, sur les données américaines (lycées, universités). */
const US_PHASES = new Set<CareerPhase>(['high_school', 'ncaa']);

/** Première phase de carrière d'un joueur de 14 ans selon sa nation. */
export function firstPhase(nation: string): CareerPhase {
  return EUROPEAN_PATHWAY.has(nation) ? 'fr_youth' : 'high_school';
}

/** Monnaie du pays d'origine (gains de carrière affichés dans cette monnaie). */
export function homeCurrency(nation: string): Currency {
  return EUROPEAN_PATHWAY.has(nation) ? 'EUR' : 'USD';
}

/**
 * Monnaie d'une phase : euros en Europe, dollars en Amérique. La draft garde la monnaie de la
 * phase précédente (le joueur n'a pas encore changé de continent).
 */
export function phaseCurrency(phase: CareerPhase, current: Currency): Currency {
  if (EUROPEAN_PHASES.has(phase)) return 'EUR';
  if (phase === 'draft' || phase === 'retired') return current;
  return 'USD';
}

/**
 * Nation dont les données servent à la phase en cours : un Français parti en prep school puis en
 * NCAA joue contre des lycées et des universités américains.
 */
export function hostNation(state: GameState): string {
  return US_PHASES.has(state.phase) ? 'US' : state.player.identity.nationality;
}

/** Conversion d'un montant d'une monnaie à l'autre (taux fixe du fichier d'équilibre). */
export function convert(amount: number, from: Currency, to: Currency): number {
  if (from === to) return amount;
  const rate = balance.economy.eurUsd;
  return Math.round(from === 'EUR' ? amount * rate : amount / rate);
}
