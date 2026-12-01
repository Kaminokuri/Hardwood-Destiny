import { balance, getNationData, teams } from '@hd/data';
import { z } from 'zod';
import type { Rng } from '../../core/rng';
import type { GameState } from '../../core/state';
import { clubRating, initWorld, leagueOf, type WorldState } from './leagues';

/**
 * Filière de formation du jeune joueur : club amateur, Pôle Espoirs régional, centre de formation
 * d'un club professionnel, ou Pôle France (INSEP).
 */
export const YouthTrackSchema = z.enum(['amateur', 'pole', 'academy', 'insep']);
export type YouthTrack = z.infer<typeof YouthTrackSchema>;

/**
 * Niveau où joue le joueur cette saison : championnats jeunes (régional ou Élite), seniors amateurs
 * (NM3, NM2), Espoirs (moins de 21 ans des centres de formation), ou l'équipe première de son club.
 */
export const EuroLevelSchema = z.enum([
  'u15',
  'u15_elite',
  'u18',
  'u18_elite',
  'nm3',
  'nm2',
  'espoirs',
  'pro',
]);
export type EuroLevel = z.infer<typeof EuroLevelSchema>;

/** Contrats en France : licence amateur, convention aspirant (U16-U18) ou stagiaire (U19-U21), pro. */
export const EuroContractKindSchema = z.enum(['amateur', 'aspirant', 'stagiaire', 'pro']);
export type EuroContractKind = z.infer<typeof EuroContractKindSchema>;

export const EuroContractSchema = z.object({
  kind: EuroContractKindSchema,
  clubId: z.string(),
  startSeason: z.string(),
  years: z.number().int().min(1),
  /** Salaire annuel brut (EUR). */
  salary: z.number().int().min(0),
  /** Clause de sortie (EUR) : ce qu'une équipe NBA ou un autre club doit payer pour libérer le joueur. */
  buyout: z.number().int().min(0).optional(),
  /** Clause de sortie NBA : le joueur peut partir en NBA sans indemnité. */
  nbaOut: z.boolean().optional(),
});
export type EuroContract = z.infer<typeof EuroContractSchema>;

/** Situation de la saison suivante, décidée à l'intersaison (club, niveau, contrat, ou départ en NCAA). */
export const EuroMoveSchema = z.object({
  clubId: z.string(),
  level: EuroLevelSchema,
  track: YouthTrackSchema.optional(),
  contract: EuroContractSchema.optional(),
  /** Contrat NBA signé depuis l'Europe (équipe). */
  nbaTeamId: z.string().optional(),
  /** Prêt d'une saison : club prêteur, qui garde le contrat, et niveau du joueur avant le prêt. */
  loanFrom: z.string().optional(),
  loanLevel: EuroLevelSchema.optional(),
  /** Retour de prêt dans le club prêteur. */
  loanReturn: z.boolean().optional(),
  ncaa: z
    .object({
      tier: z.enum(['power', 'mid_major', 'low_major', 'd2', 'juco']),
      teamId: z.string().optional(),
    })
    .optional(),
});
export type EuroMove = z.infer<typeof EuroMoveSchema>;

export const EuropeStateSchema = z.object({
  track: YouthTrackSchema.optional(),
  /** Club actuel : club professionnel (« eu.… ») ou club amateur de sa ville (« am.<ville> »). */
  clubId: z.string(),
  /** Club formateur (indemnité de formation si le joueur part ailleurs). */
  formationClubId: z.string().optional(),
  level: EuroLevelSchema,
  contract: EuroContractSchema.optional(),
  /** Saisons professionnelles jouées en Europe. */
  proSeasons: z.number().int().min(0),
  /** Saison suivante, décidée à l'intersaison. */
  next: EuroMoveSchema.optional(),
  /** Prêt en cours : le club prêteur (propriétaire du contrat). */
  loan: z.object({ parentClubId: z.string(), parentLevel: EuroLevelSchema.optional() }).optional(),
});
export type EuropeState = z.infer<typeof EuropeStateSchema>;

/** Club amateur d'une ville (son nom est généré à l'affichage à partir de la ville). */
export const amateurClubId = (cityId: string) => `am.${cityId}`;
export const isAmateurClub = (clubId: string) => clubId.startsWith('am.');

/** Premier club : le club amateur de la ville de naissance. */
export function initialEurope(state: GameState): EuropeState {
  return {
    track: 'amateur',
    clubId: amateurClubId(state.player.identity.birthPlace.cityId),
    level: 'u15',
    proSeasons: 0,
  };
}

const frPlaces = () => getNationData('FR').places;

function cityOf(cityId: string) {
  for (const region of frPlaces().regions) {
    const city = region.cities.find((c) => c.id === cityId);
    if (city) return { region, city };
  }
  return undefined;
}

/**
 * Bonus de niveau d'un club amateur selon la taille de sa ville : le club d'une grande ville
 * attire les meilleurs jeunes du coin (Paris ≈ +2,6, une ville de 20 000 habitants ≈ −1,4).
 */
export function amateurStrengthBonus(clubId: string): number {
  const found = cityOf(clubId.replace(/^am\./, ''));
  if (!found) return 0;
  return Math.round((Math.log10(found.city.population) - 5) * 2 * 10) / 10;
}

/** Variante de nom d'un club amateur (« US … », « … Basket »…), stable pour une ville donnée. */
export function amateurClubVariant(clubId: string, variants = 4): number {
  let hash = 0;
  for (const char of clubId) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return hash % variants;
}

/** Monde européen de la partie (créé à la première saison qui en a besoin). */
export function ensureWorld(state: GameState): WorldState {
  state.world ??= initWorld(state.clock.season);
  return state.world;
}

/** Monde européen en lecture seule (celui de départ s'il n'existe pas encore). */
export function worldOf(state: GameState): WorldState {
  return state.world ?? initWorld(state.clock.season);
}

/** Force d'équipe des championnats jeunes et amateurs (échelle des attributs). */
const LEVEL_STRENGTH: Record<Exclude<EuroLevel, 'pro'>, number> = {
  u15: 37,
  u15_elite: 42,
  u18: 44,
  u18_elite: 49,
  nm3: 46,
  nm2: 49,
  espoirs: 51,
};

/** Niveau moyen de l'effectif professionnel par rapport à la force du club. */
export const EURO_ROSTER_OFFSET = balance.france.rosterOffset;

/** Ligue affichée pour un niveau donné (« fr.u18_elite »…) ; l'équipe première joue dans la ligue de son club. */
export function euroLeague(state: GameState): string {
  const europe = state.europe;
  if (!europe) return 'fr.u15';
  if (europe.level !== 'pro') return `fr.${europe.level}`;
  return leagueOf(worldOf(state), europe.clubId) ?? 'fr.nm1';
}

const academyOf = (clubId: string) => teams.find((t) => t.id === clubId)?.academy ?? 50;

/** Équipes jeunes de la région : clubs amateurs des villes voisines. */
function amateurOpponents(state: GameState): string[] {
  const { places } = getNationData(state.player.identity.nationality);
  const home = state.europe?.clubId;
  const region = places.regions.find((r) => r.code === state.player.identity.homeRegion);
  let cities = (region?.cities ?? []).map((c) => amateurClubId(c.id));
  if (cities.length < 4) {
    cities = places.regions
      .filter((r) => r.region === region?.region)
      .flatMap((r) => r.cities.map((c) => amateurClubId(c.id)));
  }
  return cities.filter((id) => id !== home);
}

/** Championnats Élite jeunes et Espoirs : les équipes des centres de formation des clubs pros. */
function academyOpponents(state: GameState, level: EuroLevel): string[] {
  const world = worldOf(state);
  const leagues = level === 'espoirs' ? ['fr.betclic'] : ['fr.betclic', 'fr.elite2'];
  return leagues
    .flatMap((l) => world.leagues[l] ?? [])
    .filter((id) => id !== state.europe?.clubId && (level === 'espoirs' || academyOf(id) >= 50));
}

/**
 * Adversaires d'un club pro dans sa ligue. Une ligue étrangère peu fournie dans les données joue
 * contre l'ensemble des grands clubs européens.
 */
export function leagueOpponents(world: WorldState, league: string, clubId: string): string[] {
  const pool = (world.leagues[league] ?? []).filter((id) => id !== clubId);
  if (pool.length >= 6) return pool;
  return Object.entries(world.cups)
    .filter(([id, cup]) => cup === 'euroleague' && id !== clubId)
    .map(([id]) => id);
}

export interface EuroSeasonSetup {
  team: number;
  roster: number;
  league: string;
  /** Adversaires possibles et leur force. */
  opponents: { id: string; rating: number }[];
}

/** Force de l'équipe, de l'effectif et adversaires de la saison européenne (jeunes ou pros). */
export function euroSeasonSetup(state: GameState, rng: Rng): EuroSeasonSetup {
  const europe = state.europe!;
  const league = euroLeague(state);
  if (europe.level === 'pro') {
    const world = ensureWorld(state);
    const team = clubRating(world, europe.clubId);
    const pool = leagueOpponents(world, league, europe.clubId);
    return {
      team,
      roster: team + EURO_ROSTER_OFFSET,
      league,
      opponents: pool.map((id) => ({ id, rating: clubRating(world, id) + rng.normal(0, 1.5) })),
    };
  }
  const base = LEVEL_STRENGTH[europe.level];
  const elite = europe.level === 'u15_elite' || europe.level === 'u18_elite';
  const academyBonus = (id: string) => (academyOf(id) - 70) * 0.05;
  const team =
    base +
    (elite || europe.level === 'espoirs'
      ? academyBonus(europe.clubId)
      : amateurStrengthBonus(europe.clubId));
  const pool =
    elite || europe.level === 'espoirs'
      ? academyOpponents(state, europe.level)
      : amateurOpponents(state);
  return {
    team,
    roster: team - 3,
    league,
    opponents: pool.map((id) => ({
      id,
      rating:
        elite || europe.level === 'espoirs'
          ? base + academyBonus(id)
          : rng.normal(base + amateurStrengthBonus(id), 4),
    })),
  };
}

/** Qualité d'encadrement (0-99) : un centre de formation réputé fait progresser plus vite. */
export function euroCoaching(state: GameState): number {
  const europe = state.europe;
  if (!europe) return 46;
  if (europe.track === 'insep') return 80;
  if (isAmateurClub(europe.clubId)) return europe.track === 'pole' ? 60 : 44;
  if (europe.level === 'pro') return 55 + (clubRating(worldOf(state), europe.clubId) - 50) * 0.8;
  return 45 + academyOf(europe.clubId) * 0.3;
}

/** Exposition médiatique (0-99) : l'équipe première d'un grand club est très suivie. */
export function euroExposure(state: GameState): number {
  const europe = state.europe;
  if (!europe) return 30;
  if (europe.level === 'pro') {
    const world = worldOf(state);
    const cup = world.cups[europe.clubId];
    return Math.min(90, 30 + (clubRating(world, europe.clubId) - 50) * 2 + (cup ? 10 : 0));
  }
  return europe.track === 'insep' ? 55 : europe.level.endsWith('elite') ? 45 : 30;
}
