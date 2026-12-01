import { balance, teams } from '@hd/data';
import { traitContractFactor } from '../../player/traits';
import { z } from 'zod';
import { ageOn } from '../../core/date';
import type { Rng } from '../../core/rng';
import { nextSeason, seasonStartYear } from '../../core/season';
import type { GameState } from '../../core/state';
import { overallRating } from '../../player/overall';
import type { SeasonRecord, StatLine } from '../../season/types';
import { ContractSchema, SALARY, type Contract } from './pro';

/** Plafond salarial NBA (USD, projection 2026-27 à vérifier) et croissance annuelle. */
export const SALARY_CAP_2026 = 165_000_000;
const CAP_GROWTH = 0.05;

/** Force moyenne d'une équipe NBA (échelle des attributs) et écart entre équipes. */
export const NBA_TEAM_MEAN = 72;
const NBA_TEAM_SPREAD = 4;
/** Niveau de l'effectif par rapport à la force de l'équipe : les rotations NBA sont profondes. */
export const NBA_ROSTER_OFFSET = balance.nba.rosterOffset;

export function salaryCap(season: string): number {
  const years = Math.max(0, seasonStartYear(season) - 2026);
  return Math.round(SALARY_CAP_2026 * (1 + CAP_GROWTH) ** years);
}

/** Contrat max selon l'expérience : 25 % du plafond (0-6 ans), 30 % (7-9 ans), 35 % (10 ans et plus). */
export function maxSalary(season: string, nbaSeasons: number, supermax = false): number {
  const share = supermax || nbaSeasons >= 10 ? 0.35 : nbaSeasons >= 7 ? 0.3 : 0.25;
  return Math.round(salaryCap(season) * share);
}

export function nbaSeasonsPlayed(state: GameState): number {
  return state.career.seasons.filter((s) => s.phase === 'nba').length;
}

/** Âge du joueur à la date du tour. */
export function ageNow(state: GameState): number {
  return ageOn(
    state.player.identity.birthDate,
    state.clock.date ?? `${seasonStartYear(state.clock.season)}-09-01`,
  );
}

/** Saisons restantes d'un contrat, saison donnée comprise (0 : expiré). */
export function contractYearsLeft(contract: Contract, season: string): number {
  return Math.max(
    0,
    seasonStartYear(contract.startSeason) + contract.years - seasonStartYear(season),
  );
}

export function hasAward(state: GameState, award: Award, lastSeasons = 99): boolean {
  return state.career.seasons
    .filter((s) => s.phase === 'nba')
    .slice(-lastSeasons)
    .some((s) => s.awards?.includes(award));
}

const round10k = (n: number) => Math.round(n / 10_000) * 10_000;

/**
 * Valeur sur le marché (salaire annuel) : quasi exponentielle avec la note, réduite après 30 ans,
 * plafonnée au contrat max (supermax pour un MVP ou un All-NBA récent).
 */
export function marketValue(state: GameState, age: number): number {
  const overall = overallRating(state.player.attributes, state.player.position.primary);
  const raw = SALARY.minimum * Math.exp((overall - NBA_TEAM_MEAN + 2) / 3.6);
  const ageFactor = age <= 30 ? 1 : Math.max(0.35, 1 - (age - 30) * 0.12);
  return round10k(Math.min(maxFor(state), Math.max(SALARY.minimum, raw * ageFactor)));
}

function maxFor(state: GameState): number {
  const supermax = hasAward(state, 'mvp', 2) || hasAward(state, 'all_nba', 1);
  return maxSalary(state.clock.season, nbaSeasonsPlayed(state), supermax);
}

/** Ambition affichée d'une équipe d'après sa force prévue. */
export function teamAmbition(strength: number | undefined): 'contender' | 'playoff' | 'rebuilding' {
  if (strength === undefined) return 'playoff';
  if (strength >= NBA_TEAM_MEAN + 4) return 'contender';
  return strength >= NBA_TEAM_MEAN - 1 ? 'playoff' : 'rebuilding';
}

/** Force d'une équipe NBA pour une saison. */
export function teamStrength(rng: Rng): number {
  return Math.round(rng.normal(NBA_TEAM_MEAN, NBA_TEAM_SPREAD));
}

export const FreeAgencyOfferSchema = z.object({
  id: z.enum(['a', 'b', 'c', 'd']),
  contract: ContractSchema.optional(),
  /** Ambition de l'équipe (force prévue la saison prochaine). */
  teamStrength: z.number().optional(),
  /** Pas d'offre NBA : départ à l'étranger ou retraite. */
  exit: z.enum(['overseas', 'retire']).optional(),
});
export type FreeAgencyOffer = z.infer<typeof FreeAgencyOfferSchema>;

const nbaTeamIds = () => teams.filter((t) => t.level === 'nba').map((t) => t.id);

/** Contrat NBA commençant la saison prochaine. */
function nbaContract(state: GameState, teamId: string, salary: number, years: number): Contract {
  // Traits : Tireur d'élite, Ingérable ; Fidèle quand il prolonge avec son équipe.
  const factor = traitContractFactor(state, teamId === state.pro.contract?.teamId);
  const amount = round10k(Math.min(maxFor(state), Math.max(SALARY.minimum, salary * factor)));
  return {
    kind: amount >= maxFor(state) ? 'max' : 'standard',
    teamId,
    startSeason: nextSeason(state.clock.season),
    years,
    salary: amount,
    guaranteed: true,
  };
}

/** Durée proposée : longue pour un jeune joueur courtisé, courte pour un vétéran. */
function offerYears(age: number, value: number): number {
  if (age >= 34) return 1;
  if (age >= 31) return 2;
  return value >= 20_000_000 ? 4 : 3;
}

/**
 * Offres de free agency : l'équipe actuelle, l'offre la plus chère, un prétendant au titre
 * (salaire moindre) — ou, sans valeur NBA, le minimum, l'étranger et la retraite.
 */
export function freeAgencyOffers(state: GameState, rng: Rng, age: number): FreeAgencyOffer[] {
  const value = marketValue(state, age);
  const current = state.pro.contract?.teamId;
  const years = offerYears(age, value);
  const others = nbaTeamIds().filter((id) => id !== current);
  const pick = () => others.splice(rng.int(0, others.length - 1), 1)[0]!;
  const ids = ['a', 'b', 'c', 'd'] as const;
  const choices: FreeAgencyOffer[] = [];
  const push = (offer: Omit<FreeAgencyOffer, 'id'>) =>
    choices.push({ id: ids[choices.length]!, ...offer });
  // Intérêt des équipes : le niveau, la production de la dernière saison, l'âge.
  const overall = overallRating(state.player.attributes, state.player.position.primary);
  const last = state.career.seasons.filter((s) => s.phase === 'nba').at(-1)?.totals;
  const demand = overall + (last ? per(last, 'pts') * 0.4 : 0) - Math.max(0, age - 30) * 1.5;

  if (demand < NBA_TEAM_MEAN + 1) {
    // Peu de demande : un contrat au minimum (pas toujours), l'étranger ou la retraite.
    const chance = Math.max(0.1, Math.min(0.85, (demand - (NBA_TEAM_MEAN - 8)) / 10));
    if (rng.chance(chance)) {
      const s = teamStrength(rng);
      push({ contract: nbaContract(state, pick(), SALARY.minimum, 1), teamStrength: s });
    }
    if (age < 38) push({ exit: 'overseas' });
    push({ exit: 'retire' });
    return choices;
  }
  if (current) {
    const s = teamStrength(rng);
    push({ contract: nbaContract(state, current, value * 0.95, years), teamStrength: s });
  }
  const s1 = teamStrength(rng) - 3;
  push({ contract: nbaContract(state, pick(), value * 1.08, years), teamStrength: s1 });
  const s2 = Math.max(teamStrength(rng), NBA_TEAM_MEAN + 5);
  push({ contract: nbaContract(state, pick(), value * 0.75, years), teamStrength: s2 });
  push({ exit: age >= 34 ? 'retire' : 'overseas' });
  return choices;
}

/** Prolongation : nouveau contrat de 4 ans au-delà de l'actuel, en part de la valeur sur le marché. */
export function extensionContract(
  state: GameState,
  share: number,
  age: number,
): Contract | undefined {
  const contract = state.pro.contract;
  if (!contract) return undefined;
  const left = Math.max(0, contractYearsLeft(contract, state.clock.season) - 1);
  return nbaContract(state, contract.teamId, marketValue(state, age) * share, left + 4);
}

/** Nouvelle équipe lors d'un transfert. */
export function tradeDestination(state: GameState, rng: Rng): string {
  const current = state.pro.contract?.teamId;
  return rng.pick(nbaTeamIds().filter((id) => id !== current));
}

// --- Récompenses ---

export const AWARDS = [
  'all_star',
  'mvp',
  'all_nba',
  'roy',
  'dpoy',
  'sixth_man',
  'champion',
  'finals_mvp',
] as const;
export type Award = (typeof AWARDS)[number];

const per = (line: StatLine, key: keyof StatLine) => (line.games > 0 ? line[key] / line.games : 0);

/** Sélection au All-Star Game (mi-saison) : niveau, production et réputation. */
export function allStarSelection(state: GameState, line: StatLine, rng: Rng): boolean {
  const overall = overallRating(state.player.attributes, state.player.position.primary);
  const score = overall + per(line, 'pts') * 0.6 + state.status.reputation / 12;
  return (
    line.games >= 20 &&
    rng.chance(Math.min(0.95, Math.max(0, (score - balance.awards.allStar) / 12)))
  );
}

/**
 * Récompenses de fin de saison, attribuées face à une ligue simulée : les seuils correspondent
 * aux standards réels (un MVP tourne autour de 27 points dans une équipe qui gagne).
 */
export function seasonAwards(
  state: GameState,
  season: Pick<SeasonRecord, 'totals' | 'wins' | 'losses' | 'role' | 'playoffs'> & {
    playoffTotals?: StatLine;
  },
  rng: Rng,
  rookie: boolean,
): Award[] {
  const overall = overallRating(state.player.attributes, state.player.position.primary);
  const line = season.totals;
  const awards: Award[] = [];
  if (season.playoffs.champion) {
    awards.push('champion');
    const finals = season.playoffTotals;
    if (
      finals &&
      per(finals, 'pts') >= 18 &&
      rng.chance(Math.min(0.85, (per(finals, 'pts') - 15) / 10))
    ) {
      awards.push('finals_mvp');
    }
  }
  if (line.games < 50) return awards;
  const pts = per(line, 'pts');
  const reb = per(line, 'reb');
  const ast = per(line, 'ast');
  const winPct = season.wins / Math.max(1, season.wins + season.losses);
  const impact = overall + pts * 0.5 + (reb + ast) * 0.25 + (winPct - 0.5) * 20;
  const { mvp, allNba, royPoints, dpoy, sixthManPoints } = balance.awards;
  if (impact >= mvp && rng.chance(Math.min(0.8, (impact - mvp) / 10))) awards.push('mvp');
  if (impact >= allNba && rng.chance(Math.min(0.95, (impact - allNba) / 8))) awards.push('all_nba');
  if (awards.includes('mvp') && !awards.includes('all_nba')) awards.push('all_nba');
  if (rookie && pts >= royPoints && rng.chance(Math.min(0.9, (pts - royPoints + 1) / 8)))
    awards.push('roy');
  const a = state.player.attributes;
  const defense =
    (a.perimeterD + a.interiorD + a.steal + a.block) / 4 +
    per(line, 'stl') * 3 +
    per(line, 'blk') * 3;
  if (defense >= dpoy && rng.chance(Math.min(0.5, (defense - dpoy) / 12))) awards.push('dpoy');
  if (
    (season.role === 'rotation' || season.role === 'bench') &&
    pts >= sixthManPoints &&
    rng.chance(0.45)
  ) {
    awards.push('sixth_man');
  }
  return awards;
}

export function careerAwards(seasons: readonly SeasonRecord[]): Record<Award, number> {
  const counts = Object.fromEntries(AWARDS.map((a) => [a, 0])) as Record<Award, number>;
  for (const s of seasons) for (const a of s.awards ?? []) if (a in counts) counts[a as Award] += 1;
  return counts;
}
