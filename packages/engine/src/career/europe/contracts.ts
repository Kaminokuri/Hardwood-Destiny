import { balance, getNationData, teams, type Team } from '@hd/data';
import { traitContractFactor, traitEuroFactor } from '../../player/traits';
import { z } from 'zod';
import { ageOn } from '../../core/date';
import { Rng } from '../../core/rng';
import { seasonStartYear } from '../../core/season';
import type { GameState } from '../../core/state';
import { overallRating } from '../../player/overall';
import { CollegeTierSchema } from '../us/college';
import { ncaaInterest } from './ncaaInterest';
import { randomNbaTeam } from '../pro/pro';
import {
  amateurClubId,
  ensureWorld,
  EURO_ROSTER_OFFSET,
  EuroContractSchema,
  EuroLevelSchema,
  isAmateurClub,
  type EuroContract,
  type EuroLevel,
} from './europe';
import { clubRating, leagueOf } from './leagues';

/**
 * Contrats en Europe : à la fin des U18 puis à chaque fin de contrat, le joueur reçoit des
 * propositions (premier contrat pro, convention stagiaire en Espoirs, bourse universitaire
 * américaine, seniors amateurs). Le choix prend effet à la saison suivante.
 */

export const EuroOfferSchema = z.object({
  id: z.enum(['a', 'b', 'c', 'd']),
  kind: z.enum(['pro', 'stagiaire', 'ncaa', 'amateur', 'stay', 'retire', 'nba', 'loan']),
  clubId: z.string().optional(),
  level: EuroLevelSchema.optional(),
  contract: EuroContractSchema.optional(),
  /** Bourse universitaire : niveau et université. */
  tier: CollegeTierSchema.optional(),
  teamId: z.string().optional(),
});
export type EuroOffer = z.infer<typeof EuroOfferSchema>;

const overallOf = (state: GameState) =>
  overallRating(state.player.attributes, state.player.position.primary);

/** Âge au début de la saison suivante. */
export function nextSeasonAge(state: GameState): number {
  return ageOn(state.player.identity.birthDate, `${seasonStartYear(state.clock.season) + 1}-09-01`);
}

/** Saisons restantes d'un contrat européen (la saison en cours comprise). */
export function euroYearsLeft(contract: EuroContract, season: string): number {
  return seasonStartYear(contract.startSeason) + contract.years - seasonStartYear(season);
}

/**
 * Niveau demandé par un club pour un contrat pro : de quoi tenir un rôle de rotation dans son
 * effectif (plus la marge réglable), les clubs misant sur la progression des plus jeunes.
 */
export function proRequirement(
  state: GameState,
  clubId: string,
  age = nextSeasonAge(state),
): number {
  const { proContractMargin, youthBonusPerYear } = balance.france;
  const roster = clubRating(ensureWorld(state), clubId) + EURO_ROSTER_OFFSET;
  return (
    roster + balance.roles.rotation + proContractMargin - Math.max(0, 23 - age) * youthBonusPerYear
  );
}

/**
 * Moyens de chaque ligue par rapport à la Betclic ÉLITE : à niveau égal, un grand club étranger
 * paie davantage, un club d'ÉLITE 2 ou de NM1 beaucoup moins.
 */
const LEAGUE_PAY: Record<string, number> = { 'fr.betclic': 1, 'fr.elite2': 0.4, 'fr.nm1': 0.22 };
const FOREIGN_PAY = 2.2;
/** Salaire d'un joueur de 63 de note en Betclic ÉLITE (EUR brut annuel). */
const PAY_BASE = 70_000;

/** Salaire proposé par un club (EUR brut annuel), selon le niveau du joueur et les moyens du club. */
export function euroSalary(state: GameState, clubId: string): number {
  const league = leagueOf(ensureWorld(state), clubId) ?? 'fr.nm1';
  const factor = LEAGUE_PAY[league] ?? FOREIGN_PAY;
  const raw =
    PAY_BASE *
    factor *
    Math.exp((overallOf(state) - 63) / 5) *
    traitContractFactor(state, clubId === state.europe?.clubId) *
    traitEuroFactor(state);
  const floor = PAY_BASE * factor * 0.4;
  return Math.round(Math.min(4_000_000, Math.max(floor, raw)) / 1_000) * 1_000;
}

function proContract(state: GameState, clubId: string, years: number): EuroContract {
  const salary = euroSalary(state, clubId);
  return {
    kind: 'pro',
    clubId,
    startSeason: nextSeasonLabel(state),
    years,
    salary,
    // Clause de sortie : quelques années de salaire, que paiera une équipe NBA ou un grand club.
    buyout: Math.round((salary * 2.5) / 10_000) * 10_000,
  };
}

function stagiaireContract(state: GameState, team: Team): EuroContract {
  return {
    kind: 'stagiaire',
    clubId: team.id,
    startSeason: nextSeasonLabel(state),
    years: Math.max(1, 21 - nextSeasonAge(state)),
    salary: Math.round((9_000 + (team.academy ?? 50) * 150) / 500) * 500,
  };
}

const nextSeasonLabel = (state: GameState) => {
  const start = seasonStartYear(state.clock.season) + 1;
  return `${start}-${String((start + 1) % 100).padStart(2, '0')}`;
};

/** Clubs professionnels français (ÉLITE, ÉLITE 2, NM1), hors Pôle France. */
function frenchClubs(state: GameState): Team[] {
  const world = ensureWorld(state);
  const ids = [
    ...(world.leagues['fr.betclic'] ?? []),
    ...(world.leagues['fr.elite2'] ?? []),
    ...(world.leagues['fr.nm1'] ?? []),
  ];
  return teams.filter((t) => ids.includes(t.id) && !t.tags?.includes('federal'));
}

/** Clubs professionnels européens : la pyramide française et les grands clubs étrangers. */
function proClubs(state: GameState): Team[] {
  const world = ensureWorld(state);
  const ids = new Set(Object.values(world.leagues).flat());
  return teams.filter((t) => ids.has(t.id) && t.level === 'euro' && !t.tags?.includes('federal'));
}

/** Échelon d'une ligue : seniors amateurs et Espoirs, NM1, ÉLITE 2, Betclic ÉLITE, étranger. */
const LADDER: Record<string, number> = { 'fr.nm1': 1, 'fr.elite2': 2, 'fr.betclic': 3 };
const ladderOf = (league: string | undefined) => (league ? (LADDER[league] ?? 4) : 0);

/** Échelon et rôle du joueur la saison qui s'achève. */
function currentStanding(state: GameState): { rung: number; role: string | undefined } {
  const europe = state.europe!;
  const last = state.career.seasons.at(-1);
  const rung =
    europe.level === 'pro' && !isAmateurClub(europe.clubId)
      ? ladderOf(leagueOf(ensureWorld(state), europe.clubId))
      : 0;
  return { rung, role: last?.role };
}

/**
 * Un club recrute dans sa division ou au-dessus ; dans la division juste en dessous, seulement un
 * titulaire ; deux divisions en dessous, seulement une star. Il faut performer pour monter.
 */
function canClimb(state: GameState, clubId: string): boolean {
  const target = ladderOf(leagueOf(ensureWorld(state), clubId));
  const { rung, role } = currentStanding(state);
  const gap = target - rung;
  if (gap <= 0) return true;
  if (gap === 1) return role === 'starter' || role === 'star';
  return gap === 2 && role === 'star';
}

/** Le joueur a-t-il déjà signé un contrat professionnel (fin de l'éligibilité universitaire) ? */
const hasBeenPro = (state: GameState) =>
  state.flags.includes('signed_pro') || state.europe?.contract?.kind === 'pro';

/**
 * Propositions de l'intersaison. Le club formateur passe en premier (premier contrat pro ou
 * convention stagiaire), puis les autres clubs, une bourse universitaire, et une voie de repli.
 */
export function euroOffers(state: GameState, rng: Rng): EuroOffer[] {
  const europe = state.europe!;
  const overall = overallOf(state);
  const age = nextSeasonAge(state);
  const offers: Omit<EuroOffer, 'id'>[] = [];
  const formation = teams.find((t) => t.id === europe.formationClubId && t.level === 'euro');
  const clubs = frenchClubs(state);
  const inFrenchPro = (t: Team | undefined) => !!t && clubs.some((c) => c.id === t.id);
  const youngEnough = age <= 20;

  // Club formateur : il a la priorité pour le premier contrat pro de ses jeunes.
  if (formation && inFrenchPro(formation) && !hasBeenPro(state)) {
    if (overall >= proRequirement(state, formation.id, age)) {
      offers.push({
        kind: 'pro',
        clubId: formation.id,
        level: 'pro',
        contract: proContract(state, formation.id, 3),
      });
    } else if (youngEnough && (formation.academy ?? 0) >= 50) {
      offers.push({
        kind: 'stagiaire',
        clubId: formation.id,
        level: 'espoirs',
        contract: stagiaireContract(state, formation),
      });
    }
  }
  // Autres clubs : les plus forts qui veulent du joueur.
  const wanting = proClubs(state)
    .filter(
      (t) =>
        t.id !== formation?.id &&
        t.id !== europe.clubId &&
        overall >= proRequirement(state, t.id, age) &&
        canClimb(state, t.id),
    )
    .map((t) => ({ team: t, weight: Math.exp((clubRating(ensureWorld(state), t.id) - 55) / 3) }));
  for (let i = 0; i < 2 && wanting.length > 0; i++) {
    const team = rng.weighted(wanting.map((w) => ({ value: w.team, weight: w.weight })));
    wanting.splice(
      wanting.findIndex((w) => w.team.id === team.id),
      1,
    );
    offers.push({
      kind: 'pro',
      clubId: team.id,
      level: 'pro',
      contract: proContract(state, team.id, 2),
    });
  }
  // Un jeune sans centre de formation peut encore en rejoindre un (Espoirs Élite : clubs de l'ÉLITE).
  if (youngEnough && !offers.some((o) => o.kind === 'stagiaire') && europe.level !== 'espoirs') {
    const academies = clubs.filter(
      (t) =>
        (t.academy ?? 0) >= 50 &&
        leagueOf(ensureWorld(state), t.id) === 'fr.betclic' &&
        overall + 4 >= proRequirement(state, t.id, age),
    );
    if (academies.length > 0) {
      const team = rng.pick(academies);
      offers.push({
        kind: 'stagiaire',
        clubId: team.id,
        level: 'espoirs',
        contract: stagiaireContract(state, team),
      });
    }
  }
  // Bourse universitaire américaine : l'université qui s'intéresse au joueur et dont le nom est
  // connu. Elle passe juste après le club formateur, pour ne jamais disparaître des propositions.
  const scholarship = ncaaInterest(state).find((c) => c.known);
  if (youngEnough && !hasBeenPro(state) && scholarship) {
    const college = getNationData('US').colleges.find((c) => c.id === scholarship.teamId);
    offers.splice(Math.min(offers.length, 1), 0, {
      kind: 'ncaa',
      tier: college?.tier ?? 'low_major',
      teamId: scholarship.teamId,
    });
  }
  // NBA : l'équipe qui détient ses droits de draft, ou une équipe qui recrute un agent libre
  // confirmé en Europe. Le club européen touche la clause de sortie.
  if (nbaInterest(state)) {
    const teamId = state.pro.draft?.teamId ?? randomNbaTeam(rng);
    offers.unshift({ kind: 'nba', teamId });
  }
  // En fin de carrière, on peut choisir de raccrocher.
  if (age >= 32) offers.splice(Math.min(offers.length, 2), 0, { kind: 'retire' });
  const kept = offers.slice(0, 3);
  kept.push(fallbackOffer(state, age));
  const ids = ['a', 'b', 'c'] as const;
  return kept.map((o, i) => ({ ...o, id: i === kept.length - 1 ? 'd' : ids[i]! }));
}

/** Voie de repli : rester en Espoirs, ou jouer en seniors amateurs avec le club de sa ville. */
function fallbackOffer(state: GameState, age: number): Omit<EuroOffer, 'id'> {
  const europe = state.europe!;
  // En prêt : rester, c'est rentrer dans le club prêteur, au niveau d'avant le prêt.
  if (europe.loan && europe.contract && euroYearsLeft(europe.contract, state.clock.season) > 1) {
    return {
      kind: 'stay',
      clubId: europe.loan.parentClubId,
      level: europe.loan.parentLevel ?? 'pro',
    };
  }
  if (europe.level === 'espoirs' && age <= 20)
    return { kind: 'stay', clubId: europe.clubId, level: 'espoirs' };
  const pro =
    europe.level === 'pro' && europe.contract?.kind === 'pro' && !isAmateurClub(europe.clubId);
  // Encore sous contrat (sollicité en cours de contrat) : rester, sans rien changer.
  if (pro && euroYearsLeft(europe.contract!, state.clock.season) > 1) {
    return { kind: 'stay', clubId: europe.clubId, level: 'pro' };
  }
  // Fin de contrat : le club propose de prolonger s'il compte encore sur le joueur.
  if (pro && overallOf(state) >= proRequirement(state, europe.clubId, age) - 2) {
    return {
      kind: 'stay',
      clubId: europe.clubId,
      level: 'pro',
      contract: proContract(state, europe.clubId, age >= 31 ? 1 : 2),
    };
  }
  const home = isAmateurClub(europe.clubId)
    ? europe.clubId
    : amateurClubId(state.player.identity.birthPlace.cityId);
  const level: EuroLevel = overallOf(state) >= 50 ? 'nm2' : 'nm3';
  return { kind: 'amateur', clubId: home, level };
}

/** Le joueur choisit une proposition : elle s'appliquera au début de la saison suivante. */
export function acceptEuroOffer(state: GameState, offer: EuroOffer): void {
  const europe = state.europe!;
  state.flags = state.flags.filter((f) => f !== 'contract_decision' && f !== 'wants_out');
  if (offer.kind === 'retire') {
    state.flags.push('retire');
    return;
  }
  if (offer.kind === 'nba' && offer.teamId) {
    europe.next = { clubId: europe.clubId, level: europe.level, nbaTeamId: offer.teamId };
    return;
  }
  if (offer.kind === 'loan' && offer.clubId) {
    // Prêt d'une saison : le contrat reste celui du club prêteur, qui récupère le joueur ensuite.
    europe.next = {
      clubId: offer.clubId,
      level: 'pro',
      ...(europe.contract ? { contract: europe.contract } : {}),
      loanFrom: europe.loan?.parentClubId ?? europe.clubId,
      loanLevel: europe.loan?.parentLevel ?? europe.level,
    };
    return;
  }
  if (offer.kind === 'ncaa' && offer.tier) {
    europe.next = {
      clubId: europe.clubId,
      level: europe.level,
      ncaa: { tier: offer.tier, ...(offer.teamId ? { teamId: offer.teamId } : {}) },
    };
    state.flags.push('fr_to_ncaa');
    return;
  }
  // Rester en Espoirs : la convention en cours continue.
  const contract = offer.contract ?? (offer.kind === 'stay' ? europe.contract : undefined);
  europe.next = {
    clubId: offer.clubId ?? europe.clubId,
    level: offer.level ?? europe.level,
    ...(offer.kind === 'stagiaire' ? { track: 'academy' as const } : {}),
    ...(contract ? { contract } : {}),
    ...(europe.loan && offer.clubId === europe.loan.parentClubId ? { loanReturn: true } : {}),
  };
  if (offer.kind === 'pro') state.flags.push('signed_pro');
}

/**
 * Intérêt de la NBA pour un joueur d'Europe : l'équipe qui détient ses droits de draft, ou une
 * équipe qui recrute un joueur jamais drafté, joueur d'EuroLeague ou star d'une grande ligue.
 */
export function nbaInterest(state: GameState): boolean {
  const europe = state.europe;
  if (!europe) return false;
  const { rightsOverall, freeAgentOverall, freeAgentMaxAge } = balance.france;
  const overall = overallOf(state);
  const age = nextSeasonAge(state);
  if (state.flags.includes('nba_rights')) return overall >= rightsOverall && age <= 31;
  if (state.pro.draft || age < 22 || age > freeAgentMaxAge || overall < freeAgentOverall) {
    return false;
  }
  const world = ensureWorld(state);
  const topLeague = ladderOf(leagueOf(world, europe.clubId)) >= 3;
  return (
    world.cups[europe.clubId] === 'euroleague' ||
    (state.career.seasons.at(-1)?.role === 'star' && topLeague)
  );
}

/**
 * Prêt d'un jeune joueur peu utilisé en Betclic ÉLITE : des clubs d'ÉLITE 2 (ou de NM1) où il
 * serait titulaire l'accueillent une saison pour qu'il joue. Il peut aussi rester se battre.
 */
export function loanOffers(state: GameState, rng: Rng): EuroOffer[] {
  const europe = state.europe!;
  const world = ensureWorld(state);
  const overall = overallOf(state);
  // Titulaire probable : niveau du joueur face à l'effectif du club, avec la confiance faite aux jeunes.
  const fits = (id: string) =>
    overall + balance.france.youthTrust - (clubRating(world, id) + EURO_ROSTER_OFFSET) >=
    balance.roles.starter - 2;
  const pick = (league: string, exclude: string[]) => {
    const clubs = (world.leagues[league] ?? []).filter(
      (id) =>
        fits(id) &&
        !exclude.includes(id) &&
        !teams.find((t) => t.id === id)?.tags?.includes('federal'),
    );
    if (clubs.length === 0) return undefined;
    // Les clubs les plus ambitieux d'abord : le meilleur niveau où le joueur jouera vraiment.
    return rng.weighted(
      clubs.map((id) => ({ value: id, weight: Math.exp(clubRating(world, id) / 3) })),
    );
  };
  const loans: string[] = [];
  // Un stagiaire part d'abord en NM1 ; un pro peu utilisé, plutôt en ÉLITE 2.
  const leagues =
    europe.level === 'espoirs'
      ? ['fr.nm1', 'fr.nm1', 'fr.elite2']
      : ['fr.elite2', 'fr.elite2', 'fr.nm1'];
  for (const league of leagues) {
    if (loans.length >= 2) break;
    const club = pick(league, loans);
    if (club) loans.push(club);
  }
  const ids = ['a', 'b', 'c'] as const;
  const offers: EuroOffer[] = loans.map((clubId, i) => ({
    id: ids[i]!,
    kind: 'loan',
    clubId,
    level: 'pro',
  }));
  offers.push({ id: 'd', kind: 'stay', clubId: europe.clubId, level: europe.level });
  return offers;
}

/**
 * Candidat à un prêt, à la fin de la saison : un jeune pro (21 ans au plus) peu utilisé en Betclic
 * ÉLITE, ou un stagiaire (20 ans au plus) des Espoirs, pour qui un club d'ÉLITE 2 ou de NM1 où il
 * serait titulaire existe.
 */
export function loanCandidate(state: GameState): boolean {
  const europe = state.europe;
  if (!europe || state.phase !== 'euro_pro' || europe.loan || !europe.contract) return false;
  const age = nextSeasonAge(state);
  const role = state.season?.role;
  const benchPro =
    europe.level === 'pro' &&
    europe.contract.kind === 'pro' &&
    leagueOf(ensureWorld(state), europe.clubId) === 'fr.betclic' &&
    (role === 'bench' || role === 'rotation') &&
    age <= 21;
  const prospect = europe.level === 'espoirs' && europe.contract.kind === 'stagiaire' && age <= 20;
  if (!benchPro && !prospect) return false;
  return loanOffers(state, Rng.fromSeed(`${state.rng.seed}:loan:${state.clock.season}`)).some(
    (o) => o.kind === 'loan',
  );
}

/** Faut-il décider de la saison suivante à cette intersaison ? */
export function needsContractDecision(state: GameState): boolean {
  const europe = state.europe;
  if (!europe) return false;
  if (state.phase === 'fr_youth') return state.clock.yearIndex === 3;
  if (state.phase !== 'euro_pro') return false;
  // Une université connue s'intéresse à un jeune sans contrat pro : la bourse est proposée chaque été.
  if (ncaaInterest(state).some((c) => c.known)) return true;
  // En prêt : le club prêteur récupère son joueur, sauf fin de contrat ou intérêt de la NBA.
  if (europe.loan) {
    return (
      !europe.contract ||
      euroYearsLeft(europe.contract, state.clock.season) <= 1 ||
      (europe.loan.parentLevel === 'espoirs' && nextSeasonAge(state) >= 21) ||
      nbaInterest(state)
    );
  }
  if (europe.level === 'espoirs')
    return (
      nextSeasonAge(state) >= 21 ||
      !europe.contract ||
      euroYearsLeft(europe.contract, state.clock.season) <= 1
    );
  if (!europe.contract || europe.contract.kind !== 'pro') return true;
  if (euroYearsLeft(europe.contract, state.clock.season) <= 1) return true;
  // En cours de contrat : une star d'un club hors EuroLeague est sollicitée, et un joueur qui
  // demande à partir écoute les propositions.
  const last = state.career.seasons.at(-1);
  const cup = ensureWorld(state).cups[europe.clubId];
  // Une université américaine dont l'offre est connue : chaque été, la porte reste ouverte.
  return (
    nbaInterest(state) ||
    state.flags.includes('wants_out') ||
    (last?.role === 'star' && cup !== 'euroleague')
  );
}
