import { balance, getNationData, teams, type Team } from '@hd/data';
import { z } from 'zod';
import type { Rng } from '../../core/rng';
import type { GameState } from '../../core/state';
import { overallRating } from '../../player/overall';
import { SchoolSchema, transferTarget } from '../../player/school';
import { luckySurprise } from '../surprise';
import { amateurClubId, ensureWorld, EuroContractSchema, type EuroContract } from './europe';

/**
 * Filière française des jeunes : le club de la saison des 14 ans (choix du premier tour), puis le
 * carrefour des 15 ans (INSEP, centres de formation, prep school américaine ou rester amateur).
 */

const overallOf = (state: GameState) =>
  overallRating(state.player.attributes, state.player.position.primary);

/** Un club proposé pour la saison des 14 ans. */
export const YouthClubChoiceSchema = z.object({
  id: z.enum(['a', 'b', 'c', 'd']),
  kind: z.enum(['home_club', 'top_club', 'pole', 'u15_elite']),
  clubId: z.string(),
  /** Niveau insuffisant : l'option est affichée mais verrouillée. */
  locked: z.boolean().optional(),
  /** Offre surprise : le centre de formation veut le joueur malgré son niveau. */
  surprise: z.boolean().optional(),
});
export type YouthClubChoice = z.infer<typeof YouthClubChoiceSchema>;

/** Une proposition du carrefour des 15 ans. */
export const AcademyOfferSchema = z.object({
  id: z.enum(['a', 'b', 'c', 'd']),
  kind: z.enum(['insep', 'academy', 'prep_school', 'trials', 'stay']),
  /** Club du centre de formation (ou club amateur pour « rester »). */
  clubId: z.string().optional(),
  /** Convention aspirant proposée. */
  contract: EuroContractSchema.optional(),
  /** Prep school américaine qui offre une bourse. */
  school: SchoolSchema.optional(),
});
export type AcademyOffer = z.infer<typeof AcademyOfferSchema>;

const { places: frPlaces } = getNationData('FR');

/** Clubs professionnels français avec un centre de formation agréé, cette saison. */
function frenchAcademies(state: GameState): Team[] {
  const world = ensureWorld(state);
  const clubs = [...(world.leagues['fr.betclic'] ?? []), ...(world.leagues['fr.elite2'] ?? [])];
  return teams.filter((t) => clubs.includes(t.id) && (t.academy ?? 0) >= 50);
}

const regionOf = (code: string) => frPlaces.regions.find((r) => r.code === code);

/** Proximité : même ville (1,5), même région (1), même grande région (0,6), ailleurs (0,25). */
function proximity(state: GameState, team: Team): number {
  const home = state.player.identity.homeRegion;
  if (team.location.cityId === state.player.identity.birthPlace.cityId) return 1.5;
  if (team.location.region === home) return 1;
  return regionOf(team.location.region)?.region === regionOf(home)?.region ? 0.6 : 0.25;
}

/** Niveau demandé par un centre de formation : les plus réputés sont les plus sélectifs. */
export function academyRequirement(team: Team): number {
  const { academyBase, academySlope } = balance.france;
  return Math.round((academyBase + ((team.academy ?? 50) - 50) * academySlope) * 10) / 10;
}

/**
 * Saison des 14 ans : le club de sa ville, le grand club amateur de la région, le Pôle Espoirs
 * régional (le joueur joue le week-end avec son club) ou l'équipe U15 Élite d'un club pro proche.
 */
export function youthClubChoices(state: GameState): YouthClubChoice[] {
  const overall = overallOf(state);
  const home = state.player.identity.birthPlace;
  const region = regionOf(home.region);
  const homeClub = amateurClubId(home.cityId);
  const bigCity = [...(region?.cities ?? [])]
    .sort((a, b) => b.population - a.population)
    .find((c) => c.id !== home.cityId);
  const academies = frenchAcademies(state)
    .map((t) => ({ team: t, score: proximity(state, t) * 100 + (t.academy ?? 0) / 10 }))
    .sort((a, b) => b.score - a.score);
  const elite = academies[0]?.team;
  const { poleOverall, u15EliteOverall } = balance.france;
  const choices: YouthClubChoice[] = [{ id: 'a', kind: 'home_club', clubId: homeClub }];
  if (bigCity) choices.push({ id: 'b', kind: 'top_club', clubId: amateurClubId(bigCity.id) });
  choices.push({
    id: 'c',
    kind: 'pole',
    clubId: homeClub,
    ...(overall < poleOverall ? { locked: true } : {}),
  });
  if (elite) {
    choices.push({
      id: 'd',
      kind: 'u15_elite',
      clubId: elite.id,
      ...(overall < u15EliteOverall
        ? luckySurprise(state)
          ? { surprise: true }
          : { locked: true }
        : {}),
    });
  }
  return choices;
}

/** Le joueur rejoint le club choisi pour sa saison des 14 ans. */
export function joinYouthClub(state: GameState, choice: YouthClubChoice): void {
  const europe = state.europe!;
  europe.clubId = choice.clubId;
  europe.track =
    choice.kind === 'pole' ? 'pole' : choice.kind === 'u15_elite' ? 'academy' : 'amateur';
  europe.level = choice.kind === 'u15_elite' ? 'u15_elite' : 'u15';
  if (choice.kind === 'u15_elite') europe.formationClubId = choice.clubId;
  if (choice.kind === 'pole') state.flags.push('pole_espoirs');
}

/** Convention aspirant (U16-U18) : indemnité modeste, clause de sortie qui protège le club formateur. */
function aspirantContract(state: GameState, team: Team): EuroContract {
  return {
    kind: 'aspirant',
    clubId: team.id,
    startSeason: state.clock.season,
    years: 3,
    salary: Math.round((1_200 + (team.academy ?? 50) * 30) / 100) * 100,
  };
}

/**
 * Carrefour des 15 ans. Les offres dépendent du niveau du joueur et de sa détection
 * (sélections départementales et régionales) ; il peut toujours rester dans son club.
 */
export function academyOffers(state: GameState, rng: Rng): AcademyOffer[] {
  const overall = overallOf(state);
  const detected = state.flags.includes('detected_ligue');
  const { insepOverall, prepSchoolOverall } = balance.france;
  const offers: AcademyOffer[] = [];
  const ids = ['a', 'b', 'c'] as const;
  const next = () => ids[offers.length]!;

  if (overall >= insepOverall || (detected && overall >= insepOverall - 2)) {
    offers.push({ id: next(), kind: 'insep', clubId: 'eu.cfbb' });
  }
  // Centres qui veulent le joueur : son club actuel s'il y est déjà, puis les meilleurs accessibles.
  const current = state.europe?.formationClubId;
  const eligible = frenchAcademies(state)
    .filter((t) => overall + (detected ? 1.5 : 0) >= academyRequirement(t) || t.id === current)
    .map((t) => ({
      team: t,
      weight:
        (t.id === current ? 50 : 1) * proximity(state, t) * Math.exp(((t.academy ?? 50) - 60) / 15),
    }));
  const slots = prepSchoolOverall <= overall ? 1 : 2;
  for (let i = 0; i < slots && eligible.length > 0 && offers.length < 3; i++) {
    const team = rng.weighted(eligible.map((e) => ({ value: e.team, weight: e.weight })));
    eligible.splice(
      eligible.findIndex((e) => e.team.id === team.id),
      1,
    );
    offers.push({
      id: next(),
      kind: 'academy',
      clubId: team.id,
      contract: aspirantContract(state, team),
    });
  }
  if (overall >= prepSchoolOverall && offers.length < 3) {
    const school = transferTarget(state, rng, 'national_prep');
    if (school) offers.push({ id: next(), kind: 'prep_school', school });
  }
  // Personne ne s'est manifesté : on peut toujours tenter sa chance lors d'essais.
  if (!offers.some((o) => o.kind === 'academy' || o.kind === 'insep')) {
    offers.push({ id: next(), kind: 'trials' });
  }
  offers.push({ id: 'd', kind: 'stay', clubId: state.europe?.clubId });
  return offers;
}

/** Centre de formation modeste qui accepte un joueur à l'essai réussi. */
export function trialsClub(state: GameState, rng: Rng): Team | undefined {
  const pool = frenchAcademies(state)
    .filter((t) => (t.academy ?? 0) <= 66)
    .map((t) => ({ value: t, weight: proximity(state, t) }));
  return pool.length > 0 ? rng.weighted(pool) : undefined;
}

/** Chance de réussir des essais dans un centre de formation, selon le niveau du joueur. */
export function trialsChance(state: GameState): number {
  return Math.min(0.85, Math.max(0.15, (overallOf(state) - 40) / 12));
}

/**
 * Le joueur accepte une proposition du carrefour (effet à la saison suivante). Renvoie le club ou
 * le lycée rejoint, et la réussite des essais le cas échéant.
 */
export function acceptAcademyOffer(
  state: GameState,
  offer: AcademyOffer,
  rng: Rng,
): { joined?: string; success?: boolean } {
  const europe = state.europe!;
  const join = (team: Team) => {
    europe.track = 'academy';
    europe.clubId = team.id;
    europe.formationClubId = team.id;
    europe.contract = aspirantContract(state, team);
    state.flags.push('joined_academy');
  };
  switch (offer.kind) {
    case 'insep':
      europe.track = 'insep';
      europe.clubId = 'eu.cfbb';
      europe.formationClubId = 'eu.cfbb';
      state.flags.push('joined_insep');
      return { joined: 'eu.cfbb' };
    case 'academy': {
      const team = teams.find((t) => t.id === offer.clubId);
      if (team) join(team);
      return { joined: offer.clubId };
    }
    case 'trials': {
      const team = rng.float() < trialsChance(state) ? trialsClub(state, rng) : undefined;
      if (!team) {
        state.flags.push('stayed_amateur', 'trials_failed');
        return { success: false };
      }
      join(team);
      return { joined: team.id, success: true };
    }
    case 'prep_school':
      if (offer.school) {
        state.school = offer.school;
        state.finances.scholarship = true;
        state.flags.push('fr_to_us');
      }
      return { joined: offer.school?.id };
    case 'stay':
      state.flags.push('stayed_amateur');
      return { joined: europe.clubId };
  }
}
