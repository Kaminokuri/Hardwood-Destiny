/** Première saison d'une carrière : le joueur a 14 ans et entre au lycée. */
export const FIRST_SEASON = '2026-27';

/** Âge maximal en fin de carrière. */
export const MAX_CAREER_AGE = 42;

/** Année de début d'une saison : « 2026-27 » → 2026. */
export function seasonStartYear(season: string): number {
  const year = Number.parseInt(season.slice(0, 4), 10);
  if (Number.isNaN(year)) throw new RangeError(`Saison invalide : ${season}`);
  return year;
}

/** Saison suivante : « 2026-27 » → « 2027-28 ». */
export function nextSeason(season: string): string {
  const start = seasonStartYear(season) + 1;
  return `${start}-${String((start + 1) % 100).padStart(2, '0')}`;
}
