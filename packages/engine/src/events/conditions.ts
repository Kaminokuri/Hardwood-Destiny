import type { GameState } from '../core/state';
import { draftProjection, draftScore } from '../career/pro/draft';
import { exactAgeOn } from '../core/date';
import { overallRating } from '../player/overall';
import { euroLeague } from '../career/europe/europe';
import type { CalendarStep, Condition } from './schema';

const inRange = (value: number, range: { min?: number; max?: number }) =>
  (range.min === undefined || value >= range.min) &&
  (range.max === undefined || value <= range.max);

const oneOf = <T>(allowed: readonly T[] | undefined, value: T | undefined) =>
  allowed === undefined || (value !== undefined && allowed.includes(value));

/**
 * Tours du récit : les choix faits, sans le choix de la nature (2.12), qui se joue hors du temps
 * au tout premier tour (2.14). Le premier vrai choix de la carrière est donc le tour 0.
 */
export function storyTurn(state: GameState): number {
  return state.clock.turnNumber - (state.flags.includes('nature_chosen') ? 1 : 0);
}

/** Vrai si tous les critères de la condition sont remplis. */
export function matches(condition: Condition, state: GameState, step: CalendarStep): boolean {
  const { identity, attributes, position } = state.player;
  if (!oneOf(condition.stage, step.stage)) return false;
  if (!oneOf(condition.schoolYear, step.schoolYear)) return false;
  if (condition.minTurn !== undefined && storyTurn(state) < condition.minTurn) return false;
  if (condition.flags?.some((f) => !state.flags.includes(f))) return false;
  if (condition.notFlags?.some((f) => state.flags.includes(f))) return false;
  if (!oneOf(condition.position, position.primary)) return false;
  if (!oneOf(condition.background, identity.background)) return false;
  if (!oneOf(condition.origin, identity.origin)) return false;
  if (!oneOf(condition.adolescence, identity.adolescence)) return false;
  if (!oneOf(condition.entourage, identity.entourage)) return false;
  for (const [id, range] of Object.entries(condition.attributes ?? {})) {
    if (range && !inRange(attributes[id as keyof typeof attributes], range)) return false;
  }
  if (
    condition.overall &&
    !inRange(overallRating(attributes, position.primary), condition.overall)
  ) {
    return false;
  }
  if (condition.age) {
    const date = state.clock.date ?? `${state.clock.season.slice(0, 4)}-09-01`;
    if (!inRange(Math.floor(exactAgeOn(identity.birthDate, date)), condition.age)) return false;
  }
  if (
    condition.nbaSeasons &&
    !inRange(state.career.seasons.filter((s) => s.phase === 'nba').length, condition.nbaSeasons)
  ) {
    return false;
  }
  if (condition.winPct || condition.recentWins) {
    const games = (state.season?.games ?? []).filter(
      (g) => !g.playoffRound && !g.conferenceTournament,
    );
    const wins = (list: typeof games) => list.filter((g) => g.win).length;
    if (
      condition.winPct &&
      (games.length < 4 || !inRange(wins(games) / games.length, condition.winPct))
    ) {
      return false;
    }
    if (
      condition.recentWins &&
      (games.length < 5 || !inRange(wins(games.slice(-5)), condition.recentWins))
    ) {
      return false;
    }
  }
  if (condition.role && !oneOf(condition.role, state.season?.role)) return false;
  if (condition.gpa && !inRange(state.academics.gpa, condition.gpa)) return false;
  if (condition.stars && !inRange(state.recruiting.stars, condition.stars)) return false;
  if (condition.offers && !inRange(state.recruiting.offers.length, condition.offers)) return false;
  if (condition.schoolType && !oneOf(condition.schoolType, state.school?.type)) return false;
  if (condition.cash && !inRange(state.finances.cash, condition.cash)) return false;
  if (condition.collegeTier && !oneOf(condition.collegeTier, state.college?.tier)) return false;
  if (condition.draft) {
    const date = state.clock.date ?? `${state.clock.season.slice(0, 4)}-09-01`;
    const age = exactAgeOn(identity.birthDate, date);
    if (!condition.draft.includes(draftProjection(draftScore(state, age)))) return false;
  }
  if (condition.job && !oneOf(condition.job, state.finances.job ?? 'none')) return false;
  if (condition.services?.some((s) => !state.finances.services.includes(s))) return false;
  for (const [id, range] of Object.entries(condition.status ?? {})) {
    if (range && !inRange(state.status[id as keyof typeof state.status], range)) return false;
  }
  for (const [id, range] of Object.entries(condition.relations ?? {})) {
    if (range && !inRange(state.relations[id as keyof typeof state.relations], range)) return false;
  }
  if (!oneOf(condition.nation, identity.nationality)) return false;
  const europe = state.europe;
  if (!oneOf(condition.track, europe?.track)) return false;
  if (!oneOf(condition.euroLevel, europe?.level)) return false;
  if (condition.league && (!europe || !condition.league.includes(euroLeague(state)))) return false;
  if (condition.cup) {
    const cup = europe && state.world ? (state.world.cups[europe.clubId] ?? 'none') : 'none';
    if (!condition.cup.includes(cup)) return false;
  }
  if (condition.euroSeasons && !inRange(europe?.proSeasons ?? 0, condition.euroSeasons)) {
    return false;
  }
  return true;
}
