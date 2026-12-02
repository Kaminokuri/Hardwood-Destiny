import { teams, type Team } from '@hd/data';
import { z } from 'zod';
import type { Rng } from '../../core/rng';

/** Coupes d'Europe, de la plus prestigieuse à la plus modeste. */
export const CUPS = ['euroleague', 'eurocup', 'bcl', 'fiba_europe_cup'] as const;
export const CupSchema = z.enum(CUPS);
export type Cup = z.infer<typeof CupSchema>;

/** Pyramide française simulée : montées et descentes chaque saison. */
export const FRENCH_LEAGUES = ['fr.betclic', 'fr.elite2', 'fr.nm1'] as const;
export type FrenchLeague = (typeof FRENCH_LEAGUES)[number];

/** Clubs qui montent et descendent entre deux divisions voisines. */
const SWAPS = 2;

/** Niveau moyen de chaque division : un club promu se renforce, un club relégué s'affaiblit. */
const LEAGUE_ANCHOR: Record<FrenchLeague, number> = {
  'fr.betclic': 65.5,
  'fr.elite2': 58.5,
  'fr.nm1': 52.5,
};

/**
 * Le monde du basket européen, saison après saison : composition des ligues françaises, force des
 * clubs et coupes d'Europe. Part de la base réelle 2026-27 (data/nations/<pays>/clubs.json), puis évolue.
 */
export const WorldStateSchema = z.object({
  /** Saison décrite. */
  season: z.string(),
  /** Clubs de chaque ligue (ligues françaises simulées, ligues étrangères figées). */
  leagues: z.record(z.string(), z.array(z.string())),
  /** Force de chaque club cette saison (échelle des attributs). */
  ratings: z.record(z.string(), z.number()),
  /** Coupe d'Europe disputée par chaque club cette saison. */
  cups: z.record(z.string(), CupSchema),
  /** Classement final de la saison précédente, pour chaque ligue française. */
  standings: z.record(z.string(), z.array(z.string())).optional(),
});
export type WorldState = z.infer<typeof WorldStateSchema>;

const europeanClubs = (): Team[] => teams.filter((t) => t.level === 'euro');
const baseOf = (id: string) => europeanClubs().find((t) => t.id === id);
const isFrench = (league: string): league is FrenchLeague =>
  (FRENCH_LEAGUES as readonly string[]).includes(league);

/** Monde de départ : la saison réelle du fichier de données. */
export function initWorld(season: string): WorldState {
  const leagues: Record<string, string[]> = {};
  const ratings: Record<string, number> = {};
  const cups: Record<string, Cup> = {};
  for (const club of europeanClubs()) {
    (leagues[club.leagueId] ??= []).push(club.id);
    ratings[club.id] = club.strength ?? 50;
    if (club.cup) cups[club.id] = club.cup;
  }
  return { season, leagues, ratings, cups };
}

/** Ligue d'un club cette saison. */
export function leagueOf(world: WorldState, clubId: string): string | undefined {
  return Object.entries(world.leagues).find(([, clubs]) => clubs.includes(clubId))?.[0];
}

export function clubRating(world: WorldState, clubId: string): number {
  return world.ratings[clubId] ?? baseOf(clubId)?.strength ?? 50;
}

/**
 * Ambition d'un club face à sa ligue (2.14) : prétendant au titre (nettement au-dessus de la
 * moyenne), candidat aux playoffs (au-dessus), ou en reconstruction.
 */
export function clubOutlook(
  world: WorldState,
  clubId: string,
): 'contender' | 'playoff' | 'rebuilding' {
  const clubs = world.leagues[leagueOf(world, clubId) ?? ''] ?? [];
  if (clubs.length === 0) return 'playoff';
  const mean = clubs.reduce((sum, id) => sum + clubRating(world, id), 0) / clubs.length;
  const diff = clubRating(world, clubId) - mean;
  if (diff >= 3) return 'contender';
  return diff >= 0 ? 'playoff' : 'rebuilding';
}

/** Résultat réel du club du joueur, qui compte dans le classement final de sa ligue. */
export interface ClubResult {
  clubId: string;
  winPct: number;
}

/** Part de victoires attendue d'un club face à la moyenne de sa ligue. */
function expectedWinPct(rating: number, mean: number, rng: Rng): number {
  const pct = 1 / (1 + Math.exp(-(rating - mean) / 3.2)) + rng.normal(0, 0.08);
  return Math.min(0.97, Math.max(0.03, pct));
}

/** Classement final simulé d'une ligue (le club du joueur garde son vrai bilan). */
export function simulateStandings(
  world: WorldState,
  league: string,
  rng: Rng,
  result?: ClubResult,
): string[] {
  const clubs = world.leagues[league] ?? [];
  if (clubs.length === 0) return [];
  const mean = clubs.reduce((sum, id) => sum + clubRating(world, id), 0) / clubs.length;
  const scored = clubs.map((id) => ({
    id,
    pct: result?.clubId === id ? result.winPct : expectedWinPct(clubRating(world, id), mean, rng),
  }));
  return scored.sort((a, b) => b.pct - a.pct).map((s) => s.id);
}

const isFederal = (id: string) => baseOf(id)?.tags?.includes('federal') ?? false;
const hasLicense = (id: string) => baseOf(id)?.tags?.includes('euroleague_license') ?? false;

/** Coupes d'Europe de la saison suivante, selon le classement de la Betclic ÉLITE. */
function assignCups(world: WorldState, betclic: readonly string[]): Record<string, Cup> {
  const cups: Record<string, Cup> = {};
  // Clubs étrangers : leur coupe ne change pas.
  for (const [id, cup] of Object.entries(world.cups)) {
    if (baseOf(id)?.location.country !== 'FR') cups[id] = cup;
  }
  const licensed = betclic.filter(hasLicense);
  for (const id of licensed) cups[id] = 'euroleague';
  const others = betclic.filter((id) => !hasLicense(id));
  // Deux clubs français au plus en EuroLeague (une licence + une invitation), puis deux par coupe.
  const plan: Cup[] = [
    ...(licensed.length < 2 ? (['euroleague'] as Cup[]) : []),
    'eurocup',
    'eurocup',
    'bcl',
    'bcl',
    'fiba_europe_cup',
    'fiba_europe_cup',
  ];
  others.slice(0, plan.length).forEach((id, i) => (cups[id] = plan[i]!));
  return cups;
}

/** Évolution de la force d'un club : retour vers son niveau de référence, et un peu de hasard. */
function drift(world: WorldState, id: string, league: string | undefined, rng: Rng): number {
  const base = baseOf(id);
  const current = clubRating(world, id);
  let target = base?.strength ?? current;
  if (base && league && isFrench(league) && isFrench(base.leagueId)) {
    // Un club promu investit, un club relégué perd ses meilleurs joueurs.
    target += (LEAGUE_ANCHOR[league] - LEAGUE_ANCHOR[base.leagueId]) * 0.5;
  }
  const next = current + (target - current) * 0.3 + rng.normal(0, 1.2);
  return Math.round(Math.min(78, Math.max(40, next)) * 10) / 10;
}

/**
 * Fin de saison : classements, montées et descentes dans la pyramide française, coupes d'Europe,
 * puis évolution de la force des clubs. Renvoie le monde de la saison suivante.
 */
export function advanceWorld(
  world: WorldState,
  nextSeason: string,
  rng: Rng,
  result?: ClubResult,
): WorldState {
  const standings: Record<string, string[]> = {};
  for (const league of FRENCH_LEAGUES) {
    standings[league] = simulateStandings(world, league, rng, result);
  }
  const leagues: Record<string, string[]> = { ...world.leagues };
  for (let i = 0; i < FRENCH_LEAGUES.length - 1; i++) {
    const upper = FRENCH_LEAGUES[i]!;
    const lower = FRENCH_LEAGUES[i + 1]!;
    const down = standings[upper]!.slice(-SWAPS);
    // Le Pôle France (INSEP) reste en NM1 : la place revient au suivant.
    const up = standings[lower]!.filter((id) => !isFederal(id)).slice(0, SWAPS);
    leagues[upper] = [...(leagues[upper] ?? []).filter((id) => !down.includes(id)), ...up];
    leagues[lower] = [...(leagues[lower] ?? []).filter((id) => !up.includes(id)), ...down];
  }
  const next: WorldState = { season: nextSeason, leagues, ratings: {}, cups: {}, standings };
  for (const [league, clubs] of Object.entries(leagues)) {
    for (const id of clubs) next.ratings[id] = drift(world, id, league, rng);
  }
  // Les clubs relégués perdent leur place européenne ; les promus n'en ont pas encore.
  const stayed = (standings['fr.betclic'] ?? []).filter((id) =>
    leagues['fr.betclic']?.includes(id),
  );
  next.cups = assignCups(world, stayed);
  return next;
}
