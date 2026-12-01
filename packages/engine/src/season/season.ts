import { balance, getNationData, teams } from '@hd/data';
import { traitRoleBonus } from '../player/traits';
import type { Rng } from '../core/rng';
import { ageOn } from '../core/date';
import type { GameState } from '../core/state';
import { NO_PASS_NO_PLAY_GPA } from '../player/academics';
import { isInjured, passInjuryGame } from '../career/pro/injury';
import { NBA_ROSTER_OFFSET, NBA_TEAM_MEAN } from '../career/pro/nba';
import { euroSeasonSetup } from '../career/europe/europe';
import {
  EURO_PLAYOFF_ROUNDS,
  EURO_SERIES_WINS,
  playoffOpponent,
} from '../career/europe/europeSeason';
import { hostNation } from '../core/nation';
import { overallRating } from '../player/overall';
import { MINUTES_BY_ROLE, computeRole } from './role';
import { objectiveMet, pickObjective } from './objectives';
import { forceResult, simulateGame, type PlayerContext } from './simulate';
import {
  EMPTY_LINE,
  NBA_ROUNDS,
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
  if (state.phase === 'nba') {
    // Force choisie en free agency (prétendant au titre…), sinon une équipe moyenne.
    const team = state.pro.teamRating ?? NBA_TEAM_MEAN;
    return { team, roster: team + NBA_ROSTER_OFFSET };
  }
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

/**
 * Confiance du coach (relation, de -100 à +100). En Europe, les clubs font jouer leurs jeunes
 * talents : un joueur de 23 ans ou moins reçoit un bonus de confiance.
 */
function coachTrust(state: GameState): number {
  // Chouchou du coach, Ingérable : environ un rang de rôle de plus ou de moins.
  const trait = traitRoleBonus(state);
  if (state.phase !== 'euro_pro') return state.relations.coach + trait;
  const date = state.clock.date ?? `${state.clock.season.slice(0, 4)}-10-01`;
  const young = ageOn(state.player.identity.birthDate, date) <= 23;
  return state.relations.coach + trait + (young ? balance.france.youthTrust * 10 : 0);
}

/** Le joueur regarde les matchs : moyenne sous 2,0 ou année de redshirt. */
export function sitsOut(state: GameState): boolean {
  // Chez les pros, les notes ne comptent plus.
  if (state.phase !== 'high_school' && state.phase !== 'ncaa') return false;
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
  if ((state.phase === 'fr_youth' || state.phase === 'euro_pro') && state.season) {
    return [...new Set(state.season.schedule.map((g) => g.opponentId))];
  }
  if (state.phase === 'ncaa') return collegeOpponents(state);
  if (state.phase === 'g_league') {
    return teams
      .filter((t) => t.level === 'g_league' && t.id !== state.pro.gLeagueTeamId)
      .map((t) => t.id);
  }
  if (state.phase === 'nba') {
    return teams
      .filter((t) => t.level === 'nba' && t.id !== state.pro.contract?.teamId)
      .map((t) => t.id);
  }
  if (state.school?.type === 'national_prep') {
    const { highSchools } = getNationData(hostNation(state));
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
  const { colleges } = getNationData(hostNation(state));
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
  const { places } = getNationData(hostNation(state));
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
  if (state.phase !== 'high_school') return 'varsity';
  if (yearIndex === 0) return state.flags.includes('varsity') ? 'varsity' : 'jv';
  const last = state.career.seasons[state.career.seasons.length - 1];
  if (last?.level === 'varsity') return 'varsity';
  return playerOverall(state) >= levelsFor(state, 'varsity').roster - 6 ? 'varsity' : 'jv';
}

/** Début de saison : niveau d'équipe, force, effectif, calendrier, rôle. */
export function startSeason(state: GameState, rng: Rng, games: number, yearIndex = 0): SeasonState {
  if (state.phase === 'fr_youth' || state.phase === 'euro_pro')
    return startEuroSeason(state, rng, games);
  const level = decideLevel(state, yearIndex);
  state.flags = state.flags.filter((f) => f !== 'varsity' && f !== 'jv');
  state.flags.push(level);
  const base = levelsFor(state, level);
  // En NBA, la force de l'équipe est connue (free agency) ou tirée parmi les équipes de la ligue.
  const teamRating =
    state.phase === 'nba'
      ? Math.round(state.pro.teamRating ?? rng.normal(NBA_TEAM_MEAN, 4))
      : Math.round(rng.normal(base.team, 5));
  if (state.phase === 'nba') delete state.pro.teamRating;
  const opponentMean = state.phase === 'nba' ? NBA_TEAM_MEAN : base.team;
  const rosterRating =
    state.phase === 'nba' ? teamRating + NBA_ROSTER_OFFSET : Math.round(rng.normal(base.roster, 2));
  const pool = opponents(state);
  const schedule = Array.from({ length: games }, () => ({
    opponentId: rng.pick(pool),
    opponentRating: Math.round(rng.normal(opponentMean, state.phase === 'nba' ? 4 : 6)),
  }));
  const season: SeasonState = {
    level,
    teamRating,
    rosterRating,
    role: computeRole(playerOverall(state), rosterRating, coachTrust(state)),
    schedule,
    games: [],
  };
  // Pas d'objectif pour une saison passée à regarder (redshirt).
  if (!state.flags.includes('redshirt_year')) season.objective = pickObjective(state, season, rng);
  return season;
}

/**
 * Saison européenne (jeunes ou pros) : la force de l'équipe et des adversaires vient du niveau
 * joué et du monde des ligues ; le calendrier répète les adversaires de la ligue.
 */
function startEuroSeason(state: GameState, rng: Rng, games: number): SeasonState {
  state.flags = state.flags.filter((f) => f !== 'varsity' && f !== 'jv');
  const setup = euroSeasonSetup(state, rng);
  const teamRating = Math.round(rng.normal(setup.team, setup.opponents.length > 0 ? 1 : 3));
  const rosterRating = Math.round(setup.roster + teamRating - setup.team);
  const pool =
    setup.opponents.length > 0 ? setup.opponents : [{ id: 'am.local', rating: setup.team }];
  // Matchs aller-retour : chaque adversaire revient deux fois avant que le calendrier ne boucle.
  const order = rng.shuffle([...pool, ...pool]);
  const schedule = Array.from({ length: games }, (_, i) => {
    const opponent = order[i % order.length]!;
    return { opponentId: opponent.id, opponentRating: Math.round(opponent.rating) };
  });
  const season: SeasonState = {
    level: 'varsity',
    teamRating,
    rosterRating,
    role: computeRole(playerOverall(state), rosterRating, coachTrust(state)),
    schedule,
    games: [],
    league: setup.league,
  };
  season.objective = pickObjective(state, season, rng);
  return season;
}

/** Durée d'un match selon la phase de carrière. */
export function gameMinutes(state: GameState): number {
  if (state.phase === 'ncaa' || state.phase === 'fr_youth' || state.phase === 'euro_pro') return 40;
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
    ...(state.personality.style ? { style: state.personality.style } : {}),
  };
}

/** Force de l'équipe ce soir : base + apport du joueur selon son temps de jeu. */
function effectiveTeamRating(state: GameState, season: SeasonState): number {
  const share = MINUTES_BY_ROLE[season.role] / 32;
  const european = state.phase === 'euro_pro' || state.phase === 'fr_youth';
  const raw =
    (playerOverall(state) - season.rosterRating) *
    share *
    (state.phase === 'euro_pro' ? balance.france.starImpact : balance.nba.starImpact);
  // En Europe, un joueur très au-dessus de son championnat (jeunes, Espoirs) porte son équipe
  // sans la rendre invincible : son apport plafonne en douceur.
  if (!european) return season.teamRating + raw;
  const cap = balance.france.starCap;
  return season.teamRating + cap * Math.tanh(raw / cap);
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
  season.role = computeRole(playerOverall(state), season.rosterRating, coachTrust(state));
  const upcoming = season.schedule.slice(season.games.length, season.games.length + count);
  // Un joueur blessé manque les matchs à venir jusqu'à sa guérison.
  let sittingLast = ineligible;
  const games = upcoming.map((g) => {
    const sitting = ineligible || isInjured(state);
    sittingLast = sitting;
    const game = simulateGame(
      rng,
      playerContext(state, season),
      sitting ? season.teamRating : effectiveTeamRating(state, season),
      { id: g.opponentId, rating: g.opponentRating },
      undefined,
      sitting,
    );
    passInjuryGame(state);
    return game;
  });
  const played = sittingLast ? games : applyFeatured(games, effects);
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

/**
 * Playoffs NBA : séries au meilleur des 7 matchs, du tour `from` au tour `to` (deux tours par
 * semaine de jeu). Le moment décisif s'applique au premier match où une série peut basculer.
 */
export function playNbaPlayoffs(
  state: GameState,
  rng: Rng,
  effects: MatchEffects,
  from: number,
  to: number,
): GameRecord[] {
  const season = state.season!;
  season.playoffs ??= { qualified: qualifies(season), roundReached: 0, champion: false };
  const playoffs = season.playoffs;
  if (!playoffs.qualified || state.flags.includes('playoffs_out') || playoffs.champion) return [];
  const pool = opponents(state);
  const games: GameRecord[] = [];
  let pendingEffects = effects.result !== undefined || Object.keys(effects.stats).length > 0;
  for (let round = from; round <= Math.min(to, NBA_ROUNDS); round++) {
    playoffs.roundReached = round;
    const opponent = {
      id: rng.pick(pool),
      // Les équipes qualifiées sont au-dessus de la moyenne, de plus en plus au fil des tours.
      rating:
        NBA_TEAM_MEAN +
        balance.nba.playoffOpponentBase +
        round * balance.nba.playoffRoundStep +
        rng.normal(0, 2.5),
    };
    let wins = 0;
    let losses = 0;
    while (wins < 4 && losses < 4) {
      const sitting = isInjured(state);
      let game = simulateGame(
        rng,
        playerContext(state, season),
        sitting ? season.teamRating : effectiveTeamRating(state, season),
        opponent,
        round,
        sitting,
      );
      if (pendingEffects && !sitting && (wins === 3 || losses === 3)) {
        game = applyFeatured([game], effects)[0]!;
        pendingEffects = false;
      }
      passInjuryGame(state);
      games.push(game);
      if (game.win) wins++;
      else losses++;
    }
    if (losses === 4) {
      state.flags.push('playoffs_out');
      break;
    }
    if (round === NBA_ROUNDS) playoffs.champion = true;
  }
  season.games.push(...games);
  return games;
}

/**
 * Playoffs d'une ligue pro européenne, du tour `from` au tour `to` : quarts au meilleur des 3,
 * demies et finale au meilleur des 5, contre les clubs classés en face.
 */
export function playEuroPlayoffs(
  state: GameState,
  rng: Rng,
  effects: MatchEffects,
  from: number,
  to: number,
): GameRecord[] {
  const season = state.season!;
  const qualified = state.flags.includes('playoffs_qualified');
  season.playoffs ??= { qualified, roundReached: 0, champion: false };
  const playoffs = season.playoffs;
  if (!playoffs.qualified || state.flags.includes('playoffs_out') || playoffs.champion) return [];
  const games: GameRecord[] = [];
  let pendingEffects = effects.result !== undefined || Object.keys(effects.stats).length > 0;
  for (let round = from; round <= Math.min(to, EURO_PLAYOFF_ROUNDS); round++) {
    playoffs.roundReached = round;
    const opponent = playoffOpponent(state, season.league ?? '', season.rank ?? 8, round, rng);
    const needed = EURO_SERIES_WINS[round - 1]!;
    let wins = 0;
    let losses = 0;
    while (wins < needed && losses < needed) {
      const sitting = isInjured(state);
      let game = simulateGame(
        rng,
        playerContext(state, season),
        sitting ? season.teamRating : effectiveTeamRating(state, season),
        opponent,
        round,
        sitting,
      );
      if (pendingEffects && !sitting && (wins === needed - 1 || losses === needed - 1)) {
        game = applyFeatured([game], effects)[0]!;
        pendingEffects = false;
      }
      passInjuryGame(state);
      games.push(game);
      if (game.win) wins++;
      else losses++;
    }
    if (losses === needed) {
      state.flags.push('playoffs_out');
      break;
    }
    if (round === EURO_PLAYOFF_ROUNDS) playoffs.champion = true;
  }
  season.games.push(...games);
  return games;
}

export function totals(games: readonly GameRecord[]): StatLine {
  return games.reduce((sum, g) => addLines(sum, g.line), { ...EMPTY_LINE });
}

/** Bilan de fin de saison. */
export function finishSeason(state: GameState, schoolYear: string): SeasonRecord {
  const season = state.season!;
  const { wins, losses } = record(season);
  const phase =
    state.phase === 'ncaa' ||
    state.phase === 'g_league' ||
    state.phase === 'nba' ||
    state.phase === 'fr_youth' ||
    state.phase === 'euro_pro'
      ? state.phase
      : 'high_school';
  const teamId =
    phase === 'ncaa'
      ? state.college?.teamId
      : phase === 'g_league'
        ? state.pro.gLeagueTeamId
        : phase === 'nba'
          ? state.pro.contract?.teamId
          : phase === 'fr_youth' || phase === 'euro_pro'
            ? state.europe?.clubId
            : undefined;
  // En NBA (et chez les pros en Europe), les statistiques de carrière sont celles de la saison
  // régulière ; les playoffs à part.
  const nba = phase === 'nba' || (phase === 'euro_pro' && state.europe?.level === 'pro');
  const playoffGames = season.games.filter((g) => g.playoffRound);
  const result: SeasonRecord = {
    season: state.clock.season,
    schoolYear,
    phase,
    ...(teamId ? { teamId } : {}),
    ...(season.league ? { league: season.league } : {}),
    ...(season.rank ? { rank: season.rank } : {}),
    ...(phase === 'high_school' && state.school
      ? {
          school: {
            id: state.school.id,
            kind: state.school.kind,
            ...(state.school.cityId ? { cityId: state.school.cityId } : {}),
          },
        }
      : {}),
    ...(state.flags.includes('redshirt_year') ? { redshirt: true } : {}),
    ...(state.flags.includes('conference_champion') ? { conferenceChampion: true } : {}),
    level: season.level,
    role: season.role,
    wins,
    losses,
    totals: totals(nba ? season.games.filter((g) => !g.playoffRound) : season.games),
    ...(nba && playoffGames.length > 0 ? { playoffTotals: totals(playoffGames) } : {}),
    ...(season.awards?.length ? { awards: [...season.awards] } : {}),
    playoffs: season.playoffs ?? { qualified: false, roundReached: 0, champion: false },
  };
  if (season.objective) {
    result.objective = { ...season.objective, met: objectiveMet(state, season.objective, result) };
  }
  return result;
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
  const isD1 = !!state.college && !state.college.teamId.startsWith('generic.');
  // Titre de conférence : réservé aux vraies conférences de Division I.
  if (conferenceChampion && isD1) state.flags.push('conference_champion');
  const qualified = isD1 && (conferenceChampion || state.flags.includes('march_madness'));
  season.playoffs = { qualified, roundReached: 0, champion: false };
  if (qualified) {
    const { colleges } = getNationData(hostNation(state));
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
