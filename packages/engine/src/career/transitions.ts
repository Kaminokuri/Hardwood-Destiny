import type { Rng } from '../core/rng';
import { nextSeason } from '../core/season';
import type { GameState } from '../core/state';
import { exactAgeOn } from '../core/date';
import { coreGpa, eligibilityOf } from '../player/academics';
import { overallRating } from '../player/overall';
import { prospectScore, starsFor } from '../player/recruiting';
import { transferTarget } from '../player/school';
import { INITIAL_NCAA, collegeFor, tierForStars } from './college';
import {
  MAX_G_LEAGUE_SEASONS,
  affiliateOf,
  randomNbaTeam,
  signContract,
  type ContractKind,
} from './pro';

/** Dernière année « normale » du lycée (senior) ; l'année post-bac (prep school) vient après. */
const SENIOR_INDEX = 3;
const POSTGRAD_INDEX = 4;
const MAX_SEASONS = 4;
const MAX_YEARS = 5;
const JUCO_YEARS = 2;

const removeFlags = (state: GameState, ...flags: string[]) => {
  state.flags = state.flags.filter((f) => !flags.includes(f));
};
const addFlag = (state: GameState, flag: string) => {
  if (!state.flags.includes(flag)) state.flags.push(flag);
};

/** Nouveau programme : on repart de zéro avec le coach et les coéquipiers. */
function freshStart(state: GameState): void {
  state.relations.coach = 0;
  state.relations.teammates = 0;
}

/** Sortie du lycée : année post-bac, université (selon l'engagement et l'éligibilité) ou pas de fac. */
function leaveHighSchool(state: GameState, rng: Rng): void {
  const target = state.recruiting.committed ?? 'no_college';
  if (target === 'prep_year' && state.clock.yearIndex < POSTGRAD_INDEX) {
    // Une année de plus en prep school, puis un nouveau cycle de recrutement.
    state.clock.yearIndex = POSTGRAD_INDEX;
    const prep = transferTarget(state, rng, 'national_prep');
    if (prep) {
      state.school = prep;
      state.finances.scholarship = true;
      state.player.identity.homeRegion = prep.region;
    }
    delete state.recruiting.committed;
    delete state.recruiting.committedTeam;
    removeFlags(state, 'committed');
    addFlag(state, 'postgrad_year');
    freshStart(state);
    return;
  }
  if (target === 'no_college' || target === 'prep_year') {
    enterGLeague(state, rng, 'g_league');
    return;
  }

  const eligibility = state.academics.eligibility ?? eligibilityOf(coreGpa(state.academics));
  let tier = target;
  // Non qualifié : pas de Division I ni II la première année, direction la fac communautaire.
  if (eligibility === 'nonqualifier' && tier !== 'juco') {
    tier = 'juco';
    addFlag(state, 'rerouted_juco');
  }
  state.college = collegeFor(state, rng, tier, state.recruiting.committedTeam);
  state.phase = 'ncaa';
  state.clock.yearIndex = 0;
  state.ncaa = { ...INITIAL_NCAA };
  state.player.identity.homeRegion = state.college.region;
  // Redshirt académique : une première année d'entraînement, sans match.
  if (eligibility === 'redshirt' && ['power', 'mid_major', 'low_major'].includes(tier)) {
    addFlag(state, 'redshirt_year');
    addFlag(state, 'redshirt_used');
  }
  freshStart(state);
}

/** Compte l'année universitaire écoulée (saison jouée ou redshirt). */
function closeCollegeYear(state: GameState): void {
  const ncaa = state.ncaa;
  ncaa.yearsEnrolled += 1;
  if (!state.flags.includes('redshirt_year')) ncaa.seasonsPlayed += 1;
  else ncaa.redshirtUsed = true;
  removeFlags(state, 'redshirt_year', 'transferred_college', 'juco_transfer', 'rerouted_juco');
  if (state.college?.tier === 'juco') ncaa.jucoYears += 1;
}

/** Entrée dans la phase de draft (même année civile : la draft a lieu en juin). */
function toDraft(state: GameState): void {
  delete state.finances.job;
  state.phase = 'draft';
  state.clock.yearIndex = 0;
  state.clock.stepIndex = 0;
  state.clock.turnInStep = 0;
  delete state.season;
  removeFlags(state, 'declared_draft', 'nba_interest', 'draft_eligible_gl');
}

/**
 * Fin d'une phase de la saison : un joueur qui se présente à la draft (ou qui a épuisé son
 * éligibilité) quitte l'université dès la fin de l'intersaison, sans attendre l'été.
 */
export function afterStep(state: GameState, stage: string): void {
  if (stage !== 'offseason') return;
  if (state.phase === 'ncaa') {
    const playing = !state.flags.includes('redshirt_year');
    const exhausts =
      state.ncaa.seasonsPlayed + (playing ? 1 : 0) >= MAX_SEASONS ||
      state.ncaa.yearsEnrolled + 1 >= MAX_YEARS;
    const declared = state.flags.includes('declared_draft');
    if ((declared || exhausts) && state.college?.tier !== 'juco') {
      closeCollegeYear(state);
      if (declared) state.ncaa.declared = true;
      else addFlag(state, 'eligibility_exhausted');
      toDraft(state);
    }
  } else if (state.phase === 'g_league' && state.flags.includes('declared_draft')) {
    toDraft(state);
  }
}

/** Entrée en G League (contrat G League, two-way ou Exhibit 10). */
export function enterGLeague(state: GameState, rng: Rng, kind: ContractKind): void {
  delete state.finances.job;
  state.phase = 'g_league';
  state.clock.yearIndex = 0;
  const nbaTeam = kind === 'g_league' ? undefined : (state.pro.draft?.teamId ?? randomNbaTeam(rng));
  state.pro.gLeagueTeamId = affiliateOf(nbaTeam, rng);
  state.pro.contract = signContract(state, rng, kind);
  if (nbaTeam) state.pro.contract.teamId = nbaTeam;
  freshStart(state);
}

/** Contrat pris à la fin de la phase de draft, selon les choix du joueur (drapeaux contract_*). */
function leaveDraft(state: GameState, rng: Rng): void {
  const has = (flag: string) => state.flags.includes(flag);
  const drafted = state.pro.draft;
  if (has('contract_overseas')) state.phase = 'overseas';
  else if (has('retire')) state.phase = 'retired';
  else if (has('contract_nba') || (drafted?.round === 1 && !has('contract_two_way'))) {
    state.phase = 'nba';
    state.pro.contract = signContract(
      state,
      rng,
      drafted?.round === 1 ? 'rookie_scale' : 'second_round',
    );
  } else if (has('contract_two_way') || drafted) enterGLeague(state, rng, 'two_way');
  else if (has('contract_exhibit10')) enterGLeague(state, rng, 'exhibit_10');
  else enterGLeague(state, rng, 'g_league');
  removeFlags(
    state,
    'contract_nba',
    'contract_two_way',
    'contract_exhibit10',
    'contract_gleague',
    'contract_overseas',
    'drafted_r1',
    'drafted_r2',
    'drafted_early_r2',
    'undrafted',
  );
}

/** Fin d'une saison de G League : contrat NBA, étranger, retraite ou nouvelle saison. */
function endGLeagueYear(state: GameState, rng: Rng): void {
  const has = (flag: string) => state.flags.includes(flag);
  state.pro.callUps = 0;
  state.pro.gLeagueSeasons += 1;
  if (has('contract_nba')) {
    state.phase = 'nba';
    state.pro.contract = signContract(state, rng, 'standard');
  } else if (has('contract_overseas')) state.phase = 'overseas';
  else if (has('retire')) state.phase = 'retired';
  else if (state.pro.gLeagueSeasons >= MAX_G_LEAGUE_SEASONS) {
    addFlag(state, 'gleague_exhausted');
    state.phase = 'overseas';
  } else {
    state.clock.yearIndex = Math.min(state.clock.yearIndex + 1, 4);
    const kind = state.pro.contract?.kind === 'two_way' ? 'two_way' : 'g_league';
    state.pro.contract = signContract(state, rng, kind);
  }
  removeFlags(state, 'contract_nba', 'contract_overseas', 'nba_interest', 'draft_eligible_gl');
}

/** Fin d'une année universitaire : sortie de JUCO, ou année suivante. */
function endCollegeYear(state: GameState, rng: Rng): void {
  const ncaa = state.ncaa;
  closeCollegeYear(state);
  if (ncaa.seasonsPlayed >= MAX_SEASONS || ncaa.yearsEnrolled >= MAX_YEARS) {
    addFlag(state, 'eligibility_exhausted');
    toDraft(state);
    return;
  }
  if (state.college?.tier === 'juco' && ncaa.jucoYears >= JUCO_YEARS) {
    // Deux ans de JUCO : transfert vers une université selon le niveau atteint.
    const age = exactAgeOn(state.player.identity.birthDate, state.clock.date ?? '2030-09-01');
    const overall = overallRating(state.player.attributes, state.player.position.primary);
    const stars = starsFor(prospectScore(state, overall, age, 0));
    state.recruiting.stars = stars;
    const tier = tierForStars(stars);
    state.college = collegeFor(state, rng, tier);
    state.player.identity.homeRegion = state.college.region;
    addFlag(state, 'juco_transfer');
    freshStart(state);
  }
  state.clock.yearIndex = Math.min(ncaa.yearsEnrolled, MAX_YEARS - 1);
}

/** Fin d'une année (après l'été) : nouvelle saison, puis transition selon la phase. */
export function endOfYear(state: GameState, rng: Rng): void {
  state.clock.season = nextSeason(state.clock.season);
  state.clock.stepIndex = 0;
  state.clock.turnInStep = 0;
  delete state.season;
  state.flags = state.flags.filter(
    (f) => !f.startsWith('playoffs_') && f !== 'march_madness' && f !== 'no_tournament',
  );
  if (state.phase === 'high_school') {
    if (state.clock.yearIndex < SENIOR_INDEX) state.clock.yearIndex += 1;
    else leaveHighSchool(state, rng);
  } else if (state.phase === 'ncaa') {
    endCollegeYear(state, rng);
  } else if (state.phase === 'draft') {
    leaveDraft(state, rng);
  } else if (state.phase === 'g_league') {
    endGLeagueYear(state, rng);
  }
}
