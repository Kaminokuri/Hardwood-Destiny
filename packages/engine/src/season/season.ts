import { getNationData, teams } from '@hd/data';
import type { Rng } from '../core/rng';
import type { GameState } from '../core/state';
import { NO_PASS_NO_PLAY_GPA } from '../player/academics';
import { overallRating } from '../player/overall';
import { MINUTES_BY_ROLE, computeRole } from './role';
import { forceResult, simulateGame, type PlayerContext } from './simulate';
import {
  EMPTY_LINE,
  NCAA_ROUNDS,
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

/** Niveau du programme (0-99) quand le joueur n'a pas encore de lycée. */
const DEFAULT_LEVEL = 46;

/**
 * Force de l'équipe et de l'effectif (échelle des attributs) selon le niveau du programme :
 * un lycée public moyen (46) ≈ 47, une prep school nationale (94) ≈ 66. La JV est 10 points en dessous.
 */
function levelsFor(state: GameState, level: 'varsity' | 'jv'): { team: number; roster: number } {
  if (state.phase === 'g_league') {
    // G League : un niveau entre la NCAA d'élite et la NBA.
    const offset = level === 'jv' ? 10 : 0;
    return { team: 60 - offset, roster: 58 - offset };
  }
  const college = state.phase === 'ncaa';
  const profile = college ? state.college?.profile : state.school?.profile;
  const programLevel = profile?.level ?? DEFAULT_LEVEL;
  // Université : des joueurs plus âgés et plus forts (un grand programme ≈ 70).
  const team = college ? 35 + programLevel * 0.37 : 30 + programLevel * 0.38;
  const roster = team - 3 + ((profile?.depth ?? programLevel) - programLevel) * 0.1;
  const offset = level === 'jv' ? 10 : 0;
  return { team: team - offset, roster: roster - offset };
}

/** Le joueur regarde les matchs : moyenne sous 2,0 ou année de redshirt. */
export function sitsOut(state: GameState): boolean {
  return state.academics.gpa < NO_PASS_NO_PLAY_GPA || state.flags.includes('redshirt_year');
}

export function playerOverall(state: GameState): number {
  return overallRating(state.player.attributes, state.player.position.primary);
}

/**
 * Adversaires : une prep school nationale affronte les grands programmes du pays ;
 * les autres lycées jouent contre les lycées des villes de leur région.
 */
function opponents(state: GameState): string[] {
  if (state.phase === 'ncaa') return collegeOpponents(state);
  if (state.phase === 'g_league') {
    return teams
      .filter((t) => t.level === 'g_league' && t.id !== state.pro.gLeagueTeamId)
      .map((t) => t.id);
  }
  if (state.school?.type === 'national_prep') {
    const { highSchools } = getNationData(state.player.identity.nationality);
    return highSchools
      .filter((s) => s.id !== state.school?.id && s.profile.level >= 72)
      .map((s) => s.id);
  }
  return opponentCities(state);
}

/**
 * Adversaires universitaires : les équipes de la conférence, puis d'autres programmes du même niveau ;
 * une fac générique (D2, JUCO) affronte des facs des villes de sa région (« cc.<ville> »).
 */
function collegeOpponents(state: GameState): string[] {
  const college = state.college;
  const { colleges } = getNationData(state.player.identity.nationality);
  if (!college || college.teamId.startsWith('generic.')) {
    return opponentCities(state).map((id) => `cc.${id}`);
  }
  const conference = colleges.filter(
    (c) => c.conferenceId === college.conferenceId && c.id !== college.teamId,
  );
  const others = colleges.filter(
    (c) => c.tier === college.tier && c.conferenceId !== college.conferenceId,
  );
  // Deux tiers de matchs de conférence (les rencontres se répètent, comme en vrai).
  return [
    ...conference.map((c) => c.id),
    ...conference.map((c) => c.id),
    ...others.map((c) => c.id),
  ];
}

/** Villes de la région du lycée (ou de la grande région si elle est trop petite). */
function opponentCities(state: GameState): string[] {
  const { places } = getNationData(state.player.identity.nationality);
  const homeCity = state.school?.cityId ?? state.player.identity.birthPlace.cityId;
  const regionCode =
    state.phase === 'ncaa'
      ? state.player.identity.homeRegion
      : (state.school?.region ?? state.player.identity.homeRegion);
  const region = places.regions.find((r) => r.code === regionCode);
  let cities = (region?.cities ?? []).map((c) => c.id).filter((id) => id !== homeCity);
  if (cities.length < 3) {
    cities = places.regions
      .filter((r) => r.region === region?.region)
      .flatMap((r) => r.cities.map((c) => c.id))
      .filter((id) => id !== homeCity);
  }
  return cities;
}

/**
 * Équipe de la saison : en freshman, selon les essais ; ensuite, un joueur déjà en varsity y reste
 * et un joueur de JV monte s'il a le niveau de l'effectif varsity.
 */
function decideLevel(state: GameState, yearIndex: number): 'varsity' | 'jv' {
  if (state.phase === 'ncaa' || state.phase === 'g_league') return 'varsity';
  if (yearIndex === 0) return state.flags.includes('varsity') ? 'varsity' : 'jv';
  const last = state.career.seasons[state.career.seasons.length - 1];
  if (last?.level === 'varsity') return 'varsity';
  return playerOverall(state) >= levelsFor(state, 'varsity').roster - 6 ? 'varsity' : 'jv';
}

/** Début de saison : niveau d'équipe, force, effectif, calendrier, rôle. */
export function startSeason(state: GameState, rng: Rng, games: number, yearIndex = 0): SeasonState {
  const level = decideLevel(state, yearIndex);
  state.flags = state.flags.filter((f) => f !== 'varsity' && f !== 'jv');
  state.flags.push(level);
  const base = levelsFor(state, level);
  const teamRating = Math.round(rng.normal(base.team, 5));
  const rosterRating = Math.round(rng.normal(base.roster, 2));
  const pool = opponents(state);
  const schedule = Array.from({ length: games }, () => ({
    opponentId: rng.pick(pool),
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

/** Durée d'un match selon la phase de carrière. */
export function gameMinutes(state: GameState): number {
  if (state.phase === 'ncaa') return 40;
  if (state.phase === 'g_league' || state.phase === 'nba') return 48;
  return 32;
}

function playerContext(state: GameState, season: SeasonState): PlayerContext {
  return {
    attributes: state.player.attributes,
    role: season.role,
    rosterRating: season.rosterRating,
    fatigue: state.status.fatigue,
    gameMinutes: gameMinutes(state),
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
function promote(state: GameState, season: SeasonState, rng: Rng): void {
  const base = levelsFor(state, 'varsity');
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
  if (season.level === 'jv' && state.flags.includes('varsity')) promote(state, season, rng);
  const ineligible = sitsOut(state);
  season.role = computeRole(playerOverall(state), season.rosterRating, state.relations.coach);
  const upcoming = season.schedule.slice(season.games.length, season.games.length + count);
  const games = upcoming.map((g) =>
    simulateGame(
      rng,
      playerContext(state, season),
      ineligible ? season.teamRating : effectiveTeamRating(state, season),
      { id: g.opponentId, rating: g.opponentRating },
      undefined,
      ineligible,
    ),
  );
  const played = ineligible ? games : applyFeatured(games, effects);
  season.games.push(...played);
  return played;
}

export function record(season: SeasonState): { wins: number; losses: number } {
  const regular = season.games.filter((g) => !g.playoffRound && !g.conferenceTournament);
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

  const pool = opponents(state);
  const ineligible = sitsOut(state);
  const games: GameRecord[] = [];
  for (let round = 1; round <= PLAYOFF_ROUNDS; round++) {
    const opponent = {
      id: rng.pick(pool),
      rating: season.teamRating + (round - 1) * 2 + rng.normal(0, 3),
    };
    const game = simulateGame(
      rng,
      playerContext(state, season),
      ineligible ? season.teamRating : effectiveTeamRating(state, season),
      opponent,
      round,
      ineligible,
    );
    games.push(game);
    season.playoffs.roundReached = round;
    if (!game.win) break;
  }
  const played = ineligible ? games : applyFeatured(games, effects);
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
  const phase =
    state.phase === 'ncaa' || state.phase === 'g_league' || state.phase === 'nba'
      ? state.phase
      : 'high_school';
  const teamId =
    phase === 'ncaa'
      ? state.college?.teamId
      : phase === 'g_league'
        ? state.pro.gLeagueTeamId
        : undefined;
  return {
    season: state.clock.season,
    schoolYear,
    phase,
    ...(teamId ? { teamId } : {}),
    ...(state.flags.includes('redshirt_year') ? { redshirt: true } : {}),
    ...(state.flags.includes('conference_champion') ? { conferenceChampion: true } : {}),
    level: season.level,
    role: season.role,
    wins,
    losses,
    totals: totals(season.games),
    playoffs: season.playoffs ?? { qualified: false, roundReached: 0, champion: false },
  };
}

/** Bilan nécessaire pour une invitation au tournoi NCAA sans gagner le tournoi de conférence. */
const AT_LARGE_WIN_PCT: Record<string, number> = { power: 0.58, mid_major: 0.72, low_major: 0.85 };

/** Invitation « at-large » au tournoi NCAA, décidée à la fin de la saison régulière. */
export function atLargeBid(state: GameState): boolean {
  const season = state.season;
  const tier = state.college?.tier;
  if (!season || !tier || !(tier in AT_LARGE_WIN_PCT)) return false;
  const { wins, losses } = record(season);
  return wins + losses > 0 && wins / (wins + losses) >= AT_LARGE_WIN_PCT[tier]!;
}

/**
 * Postseason universitaire : tournoi de conférence (3 matchs au plus), puis March Madness pour le
 * vainqueur ou une invitation « at-large » (6 tours jusqu'au titre). Le dernier match joué est le match phare.
 */
export function playCollegePostseason(
  state: GameState,
  rng: Rng,
  effects: MatchEffects,
): GameRecord[] {
  const season = state.season!;
  const pool = opponents(state);
  const ineligible = sitsOut(state);
  const team = () => (ineligible ? season.teamRating : effectiveTeamRating(state, season));
  const games: GameRecord[] = [];

  let conferenceChampion = true;
  for (let round = 1; round <= 3; round++) {
    const opponent = { id: rng.pick(pool), rating: season.teamRating + rng.normal(0, 4) };
    const game = {
      ...simulateGame(rng, playerContext(state, season), team(), opponent, undefined, ineligible),
      conferenceTournament: true,
    };
    games.push(game);
    if (!game.win) {
      conferenceChampion = false;
      break;
    }
  }
  if (conferenceChampion) state.flags.push('conference_champion');

  const isD1 = !!state.college && !state.college.teamId.startsWith('generic.');
  const qualified = isD1 && (conferenceChampion || state.flags.includes('march_madness'));
  season.playoffs = { qualified, roundReached: 0, champion: false };
  if (qualified) {
    const { colleges } = getNationData(state.player.identity.nationality);
    const field = colleges
      .filter((c) => c.id !== state.college?.teamId && c.tier !== 'low_major')
      .map((c) => c.id);
    for (let round = 1; round <= NCAA_ROUNDS; round++) {
      // Plus on avance, plus les adversaires sont forts (les grands programmes du pays).
      const opponent = { id: rng.pick(field), rating: 62 + round * 1.5 + rng.normal(0, 3) };
      const game = simulateGame(
        rng,
        playerContext(state, season),
        team(),
        opponent,
        round,
        ineligible,
      );
      games.push(game);
      season.playoffs.roundReached = round;
      if (!game.win) break;
    }
  }
  const played = ineligible ? games : applyFeatured(games, effects);
  const conference = played.filter((g) => !g.playoffRound);
  if (qualified) {
    const ncaaGames = played.filter((g) => g.playoffRound);
    const firstLoss = ncaaGames.findIndex((g) => !g.win);
    const kept = firstLoss === -1 ? ncaaGames : ncaaGames.slice(0, firstLoss + 1);
    season.playoffs.roundReached = kept.length;
    season.playoffs.champion = kept.length === NCAA_ROUNDS && kept.every((g) => g.win);
    season.games.push(...conference, ...kept);
    return [...conference, ...kept];
  }
  season.games.push(...played);
  return played;
}
