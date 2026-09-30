import { getNationData } from '@hd/data';
import type { Rng } from '../core/rng';
import type { GameState } from '../core/state';
import { overallRating } from '../player/overall';
import { MINUTES_BY_ROLE, computeRole } from './role';
import { forceResult, simulateGame, type PlayerContext } from './simulate';
import {
  EMPTY_LINE,
  PLAYOFF_ROUNDS,
  addLines,
  type GameRecord,
  type SeasonRecord,
  type SeasonState,
  type StatLine,
} from './types';

/** Effets d'un moment décisif sur le match phare. */
export interface MatchEffects {
  result?: 'win' | 'loss';
  stats: Partial<Record<keyof StatLine, number>>;
}

/** Niveau moyen des équipes et des effectifs (échelle des attributs). */
const LEVELS = {
  varsity: { team: 50, roster: 47 },
  jv: { team: 40, roster: 37 },
} as const;

export function playerOverall(state: GameState): number {
  return overallRating(state.player.attributes, state.player.position.primary);
}

/** Adversaires : les autres villes de la région (ou de la grande région si elle est trop petite). */
function opponentCities(state: GameState): string[] {
  const { places } = getNationData(state.player.identity.nationality);
  const home = state.player.identity.birthPlace;
  const region = places.regions.find((r) => r.code === state.player.identity.homeRegion);
  let cities = (region?.cities ?? []).map((c) => c.id).filter((id) => id !== home.cityId);
  if (cities.length < 3) {
    cities = places.regions
      .filter((r) => r.region === region?.region)
      .flatMap((r) => r.cities.map((c) => c.id))
      .filter((id) => id !== home.cityId);
  }
  return cities;
}

/** Début de saison : niveau d'équipe (selon les essais), force, effectif, calendrier, rôle. */
export function startSeason(state: GameState, rng: Rng, games: number): SeasonState {
  const level = state.flags.includes('varsity') ? 'varsity' : 'jv';
  const base = LEVELS[level];
  const teamRating = Math.round(rng.normal(base.team, 5));
  const rosterRating = Math.round(rng.normal(base.roster, 2));
  const cities = opponentCities(state);
  const schedule = Array.from({ length: games }, () => ({
    opponentCityId: rng.pick(cities),
    opponentRating: Math.round(rng.normal(base.team, 6)),
  }));
  return {
    level,
    teamRating,
    rosterRating,
    role: computeRole(playerOverall(state), rosterRating, state.relations.coach),
    schedule,
    games: [],
  };
}

function playerContext(state: GameState, season: SeasonState): PlayerContext {
  return {
    attributes: state.player.attributes,
    role: season.role,
    rosterRating: season.rosterRating,
    fatigue: state.status.fatigue,
  };
}

/** Force de l'équipe ce soir : base + apport du joueur selon son temps de jeu. */
function effectiveTeamRating(state: GameState, season: SeasonState): number {
  const share = MINUTES_BY_ROLE[season.role] / 32;
  return season.teamRating + (playerOverall(state) - season.rosterRating) * share * 0.5;
}

function applyFeatured(games: GameRecord[], effects: MatchEffects): GameRecord[] {
  if (
    games.length === 0 ||
    (effects.result === undefined && Object.keys(effects.stats).length === 0)
  ) {
    return games;
  }
  const last = games.length - 1;
  let featured = games[last]!;
  const line = { ...featured.line };
  for (const [key, delta] of Object.entries(effects.stats) as [keyof StatLine, number][]) {
    line[key] = Math.max(0, line[key] + delta);
  }
  featured = {
    ...featured,
    line,
    teamPts: Math.max(featured.teamPts, line.pts + 8),
    featured: true,
  };
  if (effects.result) featured = forceResult(featured, effects.result === 'win');
  else featured = { ...featured, win: featured.teamPts > featured.oppPts };
  return [...games.slice(0, last), featured];
}

/** Montée de la JV vers la varsity en cours de saison : nouvelle équipe, nouveaux adversaires. */
function promote(season: SeasonState, rng: Rng): void {
  const base = LEVELS.varsity;
  season.level = 'varsity';
  season.teamRating = Math.round(rng.normal(base.team, 5));
  season.rosterRating = Math.round(rng.normal(base.roster, 2));
  for (const game of season.schedule.slice(season.games.length)) {
    game.opponentRating = Math.round(rng.normal(base.team, 6));
  }
}

/** Joue les prochains matchs de saison régulière ; le dernier est le match phare de la semaine. */
export function playRegularGames(
  state: GameState,
  rng: Rng,
  count: number,
  effects: MatchEffects,
): GameRecord[] {
  const season = state.season!;
  if (season.level === 'jv' && state.flags.includes('varsity')) promote(season, rng);
  season.role = computeRole(playerOverall(state), season.rosterRating, state.relations.coach);
  const upcoming = season.schedule.slice(season.games.length, season.games.length + count);
  const games = upcoming.map((g) =>
    simulateGame(rng, playerContext(state, season), effectiveTeamRating(state, season), {
      cityId: g.opponentCityId,
      rating: g.opponentRating,
    }),
  );
  const played = applyFeatured(games, effects);
  season.games.push(...played);
  return played;
}

export function record(season: SeasonState): { wins: number; losses: number } {
  const regular = season.games.filter((g) => !g.playoffRound);
  const wins = regular.filter((g) => g.win).length;
  return { wins, losses: regular.length - wins };
}

/** Qualification pour les playoffs : au moins la moitié des matchs gagnés. */
export function qualifies(season: SeasonState): boolean {
  const { wins, losses } = record(season);
  return wins + losses > 0 && wins / (wins + losses) >= 0.5;
}

/** Playoffs à élimination directe ; le dernier match joué est le match phare. */
export function playPlayoffs(state: GameState, rng: Rng, effects: MatchEffects): GameRecord[] {
  const season = state.season!;
  const qualified = qualifies(season);
  season.playoffs = { qualified, roundReached: 0, champion: false };
  if (!qualified) return [];

  const cities = opponentCities(state);
  const games: GameRecord[] = [];
  for (let round = 1; round <= PLAYOFF_ROUNDS; round++) {
    const opponent = {
      cityId: rng.pick(cities),
      rating: season.teamRating + (round - 1) * 2 + rng.normal(0, 3),
    };
    const game = simulateGame(
      rng,
      playerContext(state, season),
      effectiveTeamRating(state, season),
      opponent,
      round,
    );
    games.push(game);
    season.playoffs.roundReached = round;
    if (!game.win) break;
  }
  const played = applyFeatured(games, effects);
  // Un moment décisif peut changer l'issue du dernier match : on recalcule le parcours.
  const firstLoss = played.findIndex((g) => !g.win);
  const kept = firstLoss === -1 ? played : played.slice(0, firstLoss + 1);
  season.playoffs.roundReached = kept.length;
  season.playoffs.champion = kept.length === PLAYOFF_ROUNDS && kept.every((g) => g.win);
  season.games.push(...kept);
  return kept;
}

export function totals(games: readonly GameRecord[]): StatLine {
  return games.reduce((sum, g) => addLines(sum, g.line), { ...EMPTY_LINE });
}

/** Bilan de fin de saison. */
export function finishSeason(state: GameState, schoolYear: string): SeasonRecord {
  const season = state.season!;
  const { wins, losses } = record(season);
  return {
    season: state.clock.season,
    schoolYear,
    level: season.level,
    role: season.role,
    wins,
    losses,
    totals: totals(season.games),
    playoffs: season.playoffs ?? { qualified: false, roundReached: 0, champion: false },
  };
}
