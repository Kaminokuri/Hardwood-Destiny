import type { Rng } from '../core/rng';
import { nextSeason } from '../core/season';
import type { GameState } from '../core/state';
import { exactAgeOn } from '../core/date';
import { coreGpa, eligibilityOf } from '../player/academics';
import { overallRating } from '../player/overall';
import { prospectScore, starsFor } from '../player/recruiting';
import { transferTarget } from '../player/school';
import { INITIAL_NCAA, collegeFor, tierForStars } from './college';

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
    state.phase = 'pro_pending';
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

/** Fin d'une année universitaire : draft, sortie de JUCO, ou année suivante. */
function endCollegeYear(state: GameState, rng: Rng): void {
  const ncaa = state.ncaa;
  ncaa.yearsEnrolled += 1;
  if (!state.flags.includes('redshirt_year')) ncaa.seasonsPlayed += 1;
  else ncaa.redshirtUsed = true;
  removeFlags(state, 'redshirt_year', 'transferred_college', 'juco_transfer', 'rerouted_juco');
  if (state.college?.tier === 'juco') ncaa.jucoYears += 1;

  if (state.flags.includes('declared_draft')) {
    ncaa.declared = true;
    state.phase = 'draft';
    return;
  }
  if (ncaa.seasonsPlayed >= MAX_SEASONS || ncaa.yearsEnrolled >= MAX_YEARS) {
    addFlag(state, 'eligibility_exhausted');
    state.phase = 'draft';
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
  }
}
