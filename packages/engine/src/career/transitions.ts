import { getNationData } from '@hd/data';
import { drawBirthPlace } from '../player/identity';
import type { Rng } from '../core/rng';
import { nextSeason } from '../core/season';
import type { GameState } from '../core/state';
import { ageOn, exactAgeOn } from '../core/date';
import { MAX_CAREER_AGE, seasonStartYear } from '../core/season';
import { contractYearsLeft } from './pro/nba';
import { endSponsorships, markSponsorInterest, syncSponsorFlags } from './pro/sponsors';
import { coreGpa, eligibilityOf } from '../player/academics';
import { overallRating } from '../player/overall';
import { prospectScore, starsFor } from '../player/recruiting';
import { transferTarget } from '../player/school';
import { INITIAL_NCAA, collegeFor, tierForStars } from './us/college';
import { amateurClubId, ensureWorld, isAmateurClub } from './europe/europe';
import { playsEuroPro } from './europe/europeSeason';
import {
  euroSalary,
  euroYearsLeft,
  loanCandidate,
  needsContractDecision,
  proRequirement,
} from './europe/contracts';
import { clubRating } from './europe/leagues';
import { advanceWorld, type ClubResult } from './europe/leagues';
import { currencyOf, switchCurrency } from '../player/finances';
import { phaseCurrency } from '../core/nation';
import {
  MAX_G_LEAGUE_SEASONS,
  affiliateOf,
  randomNbaTeam,
  signContract,
  type ContractKind,
} from './pro/pro';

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

  enrollCollege(state, rng, target, state.recruiting.committedTeam);
}

/**
 * Inscription à l'université (à la sortie du lycée, ou en venant d'Europe avec une bourse) :
 * un non-qualifié passe par la fac communautaire, un joueur juste éligible fait un redshirt.
 */
function enrollCollege(
  state: GameState,
  rng: Rng,
  target: 'power' | 'mid_major' | 'low_major' | 'd2' | 'juco',
  teamId: string | undefined,
): void {
  // Un joueur venu d'ailleurs s'installe dans une région américaine (facs locales, adversaires).
  const us = getNationData('US').places.regions;
  if (!us.some((r) => r.code === state.player.identity.homeRegion)) {
    state.player.identity.homeRegion = drawBirthPlace('US', rng).region;
  }
  const eligibility = state.academics.eligibility ?? eligibilityOf(coreGpa(state.academics));
  state.academics.eligibility = eligibility;
  let tier = target;
  // Non qualifié : pas de Division I ni II la première année, direction la fac communautaire.
  if (eligibility === 'nonqualifier' && tier !== 'juco') {
    tier = 'juco';
    addFlag(state, 'rerouted_juco');
  }
  state.college = collegeFor(state, rng, tier, teamId);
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
/** Inscription à la draft depuis l'Europe : on saute la combine, direction les séances d'essai. */
function toDraftFromEurope(state: GameState): void {
  toDraft(state);
  state.clock.stepIndex = 1;
  addFlag(state, 'from_europe');
  removeFlags(state, 'contract_decision');
}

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
  // Europe : un joueur inscrit à la draft part pour les séances d'essai NBA ; sinon, à l'intersaison,
  // propositions de contrat si la saison suivante n'est pas réglée.
  if (
    stage === 'postseason' &&
    state.phase === 'euro_pro' &&
    state.flags.includes('declared_draft')
  ) {
    toDraftFromEurope(state);
    syncCurrency(state);
    return;
  }
  if (stage === 'postseason' && needsContractDecision(state)) addFlag(state, 'contract_decision');
  if (stage === 'postseason' && state.phase === 'nba') {
    markContractStatus(state);
    markSponsorInterest(state);
    return;
  }
  // Europe : une belle saison attire les marques pendant l'intersaison.
  if (stage === 'postseason' && playsEuroPro(state)) markSponsorInterest(state);
  // Un jeune qui a peu joué (ou un stagiaire des Espoirs) peut être prêté pour la saison suivante.
  if (stage === 'postseason' && loanCandidate(state)) addFlag(state, 'loan_candidate');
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
  syncCurrency(state);
}

/** Âge au moment d'une transition de fin d'année (début de saison). */
function ageAtSeasonStart(state: GameState): number {
  return ageOn(state.player.identity.birthDate, `${seasonStartYear(state.clock.season)}-09-01`);
}

type ExitReason = NonNullable<GameState['pro']['exit']>['reason'];

/** Fin de carrière américaine : retraite ou départ à l'étranger. */
function exitCareer(
  state: GameState,
  kind: 'retired' | 'overseas',
  reason: ExitReason,
  rng?: Rng,
): void {
  // Depuis la 2.0, partir à l'étranger, c'est continuer sa carrière en Europe (jusqu'à 36 ans).
  if (kind === 'overseas' && rng && ageAtSeasonStart(state) < 37) {
    continueInEurope(state, rng);
    return;
  }
  state.phase = kind;
  state.pro.exit = { season: state.clock.season, age: ageAtSeasonStart(state), kind, reason };
  endSponsorships(state);
  delete state.pro.injury;
  delete state.season;
}

/**
 * Carrière en Europe après la NBA, la G League, la draft ou l'université : retour dans son club
 * s'il est encore sous contrat, sinon le meilleur club européen qui veut du joueur.
 */
function continueInEurope(state: GameState, rng: Rng): void {
  ensureWorld(state);
  endSponsorships(state);
  delete state.pro.injury;
  delete state.season;
  delete state.finances.job;
  const europe = state.europe;
  const underContract =
    europe?.contract?.kind === 'pro' && euroYearsLeft(europe.contract, state.clock.season) > 0;
  if (!europe || !underContract) {
    const clubId = bestEuropeanClub(state, rng);
    state.europe = {
      ...(europe ?? { proSeasons: 0 }),
      clubId,
      level: 'pro',
      contract: {
        kind: 'pro',
        clubId,
        startSeason: state.clock.season,
        years: 2,
        salary: euroSalary(state, clubId),
      },
    };
  } else {
    europe.level = 'pro';
  }
  if (state.phase === 'nba' || state.phase === 'g_league') addFlag(state, 'back_from_us');
  removeFlags(state, 'from_europe', 'withdrew_draft');
  state.phase = 'euro_pro';
  state.clock.yearIndex = 0;
  freshStart(state);
  addFlag(state, 'new_club');
}

/** Le meilleur club européen qui veut du joueur (ou le meilleur club de NM1, à défaut). */
function bestEuropeanClub(state: GameState, rng: Rng): string {
  const world = ensureWorld(state);
  const overall = overallRating(state.player.attributes, state.player.position.primary);
  const clubs = Object.values(world.leagues)
    .flat()
    .filter((id) => !id.startsWith('am.') && id !== 'eu.cfbb');
  const wanting = clubs
    .filter((id) => overall >= proRequirement(state, id, ageAtSeasonStart(state)))
    .sort((a, b) => clubRating(world, b) - clubRating(world, a));
  if (wanting.length > 0) return rng.pick(wanting.slice(0, 3));
  const nm1 = [...(world.leagues['fr.nm1'] ?? [])].filter((id) => id !== 'eu.cfbb');
  return nm1.sort((a, b) => clubRating(world, b) - clubRating(world, a))[0] ?? clubs[0]!;
}

/** Entrée en NBA : nouvelle équipe, nouveau départ. */
function enterNba(state: GameState): void {
  state.phase = 'nba';
  state.clock.yearIndex = 0;
  freshStart(state);
  // Un premier choix de draft attire déjà les marques.
  markSponsorInterest(state);
}

/**
 * Après les playoffs NBA : un contrat qui se termine ouvre la free agency ; un rookie du premier
 * tour peut prolonger après sa troisième saison.
 */
function markContractStatus(state: GameState): void {
  const contract = state.pro.contract;
  if (!contract) return;
  const left = contractYearsLeft(contract, state.clock.season);
  if (left <= 1) addFlag(state, 'free_agent');
  else if (contract.kind === 'rookie_scale' && left === 2) addFlag(state, 'extension_eligible');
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
  // Européen qui reste en Europe (retrait de la draft, draft-and-stash, retour au club) : il garde
  // ses droits NBA s'il a été drafté.
  if (
    has('from_europe') &&
    (has('contract_stash') || has('contract_overseas') || has('withdrew_draft'))
  ) {
    if (drafted) addFlag(state, 'nba_rights');
    if (has('withdrew_draft')) state.pro.draftStock = 0;
    continueInEurope(state, rng);
  } else if (has('contract_overseas')) exitCareer(state, 'overseas', 'choice', rng);
  else if (has('retire')) exitCareer(state, 'retired', 'choice');
  else if (has('contract_nba') || (drafted?.round === 1 && !has('contract_two_way'))) {
    enterNba(state);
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
    'contract_stash',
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
  // Le niveau minimum est vérifié quand l'équipe fait son offre (intérêt NBA) : un contrat
  // accepté mène toujours en NBA.
  if (has('contract_nba')) {
    enterNba(state);
    state.pro.contract = signContract(state, rng, 'standard');
  } else if (has('contract_overseas')) exitCareer(state, 'overseas', 'choice', rng);
  else if (has('retire')) exitCareer(state, 'retired', 'choice');
  else if (state.pro.gLeagueSeasons >= MAX_G_LEAGUE_SEASONS) {
    addFlag(state, 'gleague_exhausted');
    exitCareer(state, 'overseas', 'g_league', rng);
  } else {
    state.clock.yearIndex = Math.min(state.clock.yearIndex + 1, 4);
    const kind = state.pro.contract?.kind === 'two_way' ? 'two_way' : 'g_league';
    state.pro.contract = signContract(state, rng, kind);
  }
  removeFlags(state, 'contract_nba', 'contract_overseas', 'nba_interest', 'draft_eligible_gl');
}

/**
 * Fin d'une saison NBA : retraite (choisie, ou à 42 ans), départ à l'étranger, ou fin de contrat
 * sans nouvelle équipe ; sinon la carrière continue. Une blessure guérit en partie pendant l'été.
 */
function endNbaYear(state: GameState, rng: Rng): void {
  const has = (flag: string) => state.flags.includes(flag);
  const contract = state.pro.contract;
  const signed = contract !== undefined && contractYearsLeft(contract, state.clock.season) > 0;
  const reason = has('no_offers') ? 'no_offers' : 'choice';
  if (ageAtSeasonStart(state) >= MAX_CAREER_AGE) exitCareer(state, 'retired', 'age');
  else if (has('retire')) exitCareer(state, 'retired', reason);
  else if (has('contract_overseas')) exitCareer(state, 'overseas', reason, rng);
  else if (!signed) {
    exitCareer(state, ageAtSeasonStart(state) >= 33 ? 'retired' : 'overseas', 'no_offers', rng);
  } else {
    state.clock.yearIndex = 0;
    const injury = state.pro.injury;
    if (injury) {
      injury.gamesLeft = Math.max(0, injury.gamesLeft - 30);
      if (injury.gamesLeft === 0) {
        delete state.pro.injury;
        removeFlags(state, 'injured');
      }
    }
  }
  removeFlags(
    state,
    'retire',
    'contract_overseas',
    'no_offers',
    'free_agent',
    'extension_eligible',
    'all_star',
    'traded',
    'new_contract_season',
  );
  if (state.phase === 'nba') {
    syncSponsorFlags(state);
    markSponsorInterest(state);
  }
  // Un joueur qui vient de signer n'est pas transféré pendant la saison qui suit.
  if (has('new_contract')) {
    removeFlags(state, 'new_contract');
    addFlag(state, 'new_contract_season');
  }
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

/** Dernière année de la filière jeunes (U18) ; ensuite, la carrière continue en Europe. */
const U18_INDEX = 3;

/** Monnaie de la phase en cours : l'argent est converti au changement de continent. */
export function syncCurrency(state: GameState): void {
  switchCurrency(state.finances, phaseCurrency(state.phase, currencyOf(state.finances)));
}

/** Entrée dans la carrière européenne (fin de la filière jeunes, retour des États-Unis…). */
export function enterEuroPro(state: GameState): void {
  delete state.finances.job;
  state.phase = 'euro_pro';
  state.clock.yearIndex = 0;
  ensureWorld(state);
  freshStart(state);
}

/**
 * Applique la décision de l'intersaison (club, niveau, contrat), ou part à l'université américaine.
 * Renvoie faux si aucune décision n'avait été prise.
 */
function applyEuroMove(state: GameState, rng: Rng): boolean {
  const europe = state.europe!;
  const move = europe.next;
  removeFlags(state, 'contract_decision');
  if (!move) return false;
  delete europe.next;
  // Départ en NBA ou en NCAA pendant un prêt : le prêt s'arrête là.
  if (move.nbaTeamId || move.ncaa) {
    delete europe.loan;
    removeFlags(state, 'on_loan');
  }
  if (move.nbaTeamId) {
    // Contrat NBA : les droits de draft (contrat rookie) ou un contrat d'agent libre.
    const draft = state.pro.draft;
    const kind =
      draft && !state.pro.contract
        ? draft.round === 1
          ? 'rookie_scale'
          : 'second_round'
        : 'standard';
    removeFlags(state, 'nba_rights');
    addFlag(state, 'europe_to_nba');
    endSponsorships(state);
    enterNba(state);
    state.pro.contract = signContract(state, rng, kind);
    state.pro.contract.teamId = move.nbaTeamId;
    return true;
  }
  if (move.ncaa) {
    removeFlags(state, 'fr_to_ncaa');
    addFlag(state, 'moved_to_us');
    enrollCollege(state, rng, move.ncaa.tier, move.ncaa.teamId);
    return true;
  }
  const changedClub = move.clubId !== europe.clubId;
  // Prêt : le joueur rejoint son club d'accueil ; à la fin, il revient dans le club prêteur.
  if (move.loanFrom) {
    europe.loan = {
      parentClubId: move.loanFrom,
      ...(move.loanLevel ? { parentLevel: move.loanLevel } : {}),
    };
    addFlag(state, 'on_loan');
    addFlag(state, 'was_loaned');
  } else {
    delete europe.loan;
    removeFlags(state, 'on_loan');
  }
  europe.clubId = move.clubId;
  europe.level = move.level;
  if (move.track) europe.track = move.track;
  if (move.track === 'academy' && !isAmateurClub(move.clubId)) europe.formationClubId = move.clubId;
  if (move.contract) europe.contract = move.contract;
  else delete europe.contract;
  if (changedClub) {
    freshStart(state);
    if (move.loanReturn) addFlag(state, 'back_from_loan');
    else if (move.level === 'pro') addFlag(state, 'new_club');
  }
  if (state.phase === 'fr_youth') enterEuroPro(state);
  return true;
}

/**
 * Fin d'une saison chez les jeunes : passage dans la catégorie suivante. Après le Pôle Espoirs
 * (U15), le joueur retrouve son club ; à l'INSEP, il joue en NM1 avec le Pôle France.
 */
function endYouthYear(state: GameState, rng: Rng): void {
  const europe = state.europe!;
  // Départ pour une prep school américaine : le parcours continue au lycée, aux États-Unis.
  if (state.flags.includes('fr_to_us') && state.school) {
    removeFlags(state, 'fr_to_us');
    addFlag(state, 'school_chosen');
    addFlag(state, 'moved_to_us');
    state.phase = 'high_school';
    state.clock.yearIndex = Math.min(state.clock.yearIndex + 1, SENIOR_INDEX);
    state.player.identity.homeRegion = state.school.region;
    freshStart(state);
    return;
  }
  if (state.clock.yearIndex < U18_INDEX) {
    state.clock.yearIndex += 1;
    if (europe.track === 'pole') europe.track = 'amateur';
    if (europe.track === 'insep') {
      europe.clubId = 'eu.cfbb';
      europe.level = 'pro';
    } else if (europe.track === 'academy') {
      europe.level = 'u18_elite';
    } else {
      // Saison des 17 ans : un bon amateur joue déjà en seniors (NM3) avec son club.
      const overall = overallRating(state.player.attributes, state.player.position.primary);
      europe.level = state.clock.yearIndex === U18_INDEX && overall >= 50 ? 'nm3' : 'u18';
    }
    return;
  }
  // Fin des U18 : la décision de l'intersaison, sinon le centre de formation garde ses stagiaires
  // en Espoirs et un amateur joue en seniors.
  if (applyEuroMove(state, rng)) return;
  if (europe.track === 'academy' && !isAmateurClub(europe.clubId)) {
    europe.level = 'espoirs';
  } else if (europe.track === 'insep') {
    europe.level = 'pro';
  } else {
    europe.clubId = amateurClubId(state.player.identity.birthPlace.cityId);
    europe.level = 'nm2';
  }
  enterEuroPro(state);
}

/** Fin d'une saison européenne : retraite (choisie, ou à 42 ans) ou saison suivante. */
function endEuroYear(state: GameState, rng: Rng): void {
  const europe = state.europe!;
  if (europe.level === 'pro') europe.proSeasons += 1;
  removeFlags(
    state,
    'new_club',
    'euro_extended',
    'euro_all_star',
    'euro_trophies',
    'back_from_loan',
    'loan_candidate',
  );
  syncSponsorFlags(state);
  // Fin de prêt sans autre décision : retour dans le club prêteur, toujours sous contrat.
  const loan = europe.loan;
  if (
    loan &&
    !europe.next &&
    europe.contract &&
    euroYearsLeft(europe.contract, state.clock.season) > 0
  ) {
    europe.next = {
      clubId: loan.parentClubId,
      level: loan.parentLevel ?? 'pro',
      contract: europe.contract,
      loanReturn: true,
    };
  }
  if (ageAtSeasonStart(state) >= MAX_CAREER_AGE) exitCareer(state, 'retired', 'age');
  else if (state.flags.includes('retire')) exitCareer(state, 'retired', 'choice');
  else applyEuroMove(state, rng);
  removeFlags(state, 'retire');
}

/** Bilan du club du joueur la saison passée, pour le classement final de sa ligue. */
function lastClubResult(state: GameState): ClubResult | undefined {
  const last = state.career.seasons.at(-1);
  if (!last?.teamId?.startsWith('eu.') || last.wins + last.losses === 0) return undefined;
  return { clubId: last.teamId, winPct: last.wins / (last.wins + last.losses) };
}

/** Fin d'une année (après l'été) : nouvelle saison, puis transition selon la phase. */
export function endOfYear(state: GameState, rng: Rng): void {
  const finished = state.clock.season;
  state.clock.season = nextSeason(state.clock.season);
  // Le basket européen vit sa vie : classements, montées, descentes, coupes d'Europe.
  if (state.world && state.world.season === finished) {
    state.world = advanceWorld(state.world, state.clock.season, rng, lastClubResult(state));
  }
  state.clock.stepIndex = 0;
  state.clock.turnInStep = 0;
  delete state.season;
  state.flags = state.flags.filter(
    (f) =>
      !f.startsWith('playoffs_') &&
      !f.startsWith('intl_') &&
      f !== 'march_madness' &&
      f !== 'no_tournament',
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
  } else if (state.phase === 'nba') {
    endNbaYear(state, rng);
  } else if (state.phase === 'fr_youth') {
    endYouthYear(state, rng);
  } else if (state.phase === 'euro_pro') {
    endEuroYear(state, rng);
  }
  syncCurrency(state);
}
