import type { CalendarStep } from '../events/schema';
import { addDays } from './date';
import { seasonStartYear } from './season';

/**
 * Une date « MM-JJ » dans une saison : une saison court du 16 août au 15 août suivant.
 * (L'été — juin à mi-août — appartient donc bien à la fin de la saison, pas à son début.)
 */
export const SEASON_BOUNDARY = '08-16';

function resolve(season: string, monthDay: string): string {
  const start = seasonStartYear(season);
  return `${monthDay >= SEASON_BOUNDARY ? start : start + 1}-${monthDay}`;
}

function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);
}

/** Date d'un tour : répartie uniformément entre le début et la fin de la phase. */
export function turnDate(season: string, step: CalendarStep, turnInStep: number): string {
  const from = resolve(season, step.from);
  const to = resolve(season, step.to);
  return addDays(from, Math.round((daysBetween(from, to) * turnInStep) / step.turns));
}

/**
 * Semaines jouées par le choix en cours : la phase répartit ses semaines sur ses choix ; un choix
 * ajouté pour un événement incontournable (phase déjà terminée) n'en joue aucune.
 */
export function weeksForChoice(step: CalendarStep, turnInStep: number): number {
  if (turnInStep >= step.turns) return 0;
  const perChoice = Math.ceil(step.turns / (step.choices ?? step.turns));
  return Math.min(perChoice, step.turns - turnInStep);
}

/** Nombre de matchs de saison régulière joués pendant un tour donné de la phase. */
export function gamesForTurn(step: CalendarStep, turnInStep: number): number {
  const total = step.games ?? 0;
  const base = Math.floor(total / step.turns);
  return base + (turnInStep < total % step.turns ? 1 : 0);
}
