import type { CalendarStep } from '../events/schema';
import { addDays } from './date';
import { seasonStartYear } from './season';

/** Une date « MM-JJ » dans une saison : de juillet à décembre = première année, sinon la suivante. */
function resolve(season: string, monthDay: string): string {
  const start = seasonStartYear(season);
  const month = Number(monthDay.slice(0, 2));
  return `${month >= 7 ? start : start + 1}-${monthDay}`;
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

/** Nombre de matchs de saison régulière joués pendant un tour donné de la phase. */
export function gamesForTurn(step: CalendarStep, turnInStep: number): number {
  const total = step.games ?? 0;
  const base = Math.floor(total / step.turns);
  return base + (turnInStep < total % step.turns ? 1 : 0);
}
