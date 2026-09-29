import { seasonStartYear } from './season';

/** Date de référence d'une saison (reprise des cours, début de saison) : 1er septembre. */
export function seasonStartDate(season: string): string {
  return `${seasonStartYear(season)}-09-01`;
}

function parseDate(iso: string): { y: number; m: number; d: number } {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) throw new RangeError(`Date invalide : ${iso}`);
  return { y: Number(match[1]), m: Number(match[2]), d: Number(match[3]) };
}

/** Âge en années entières à une date donnée. */
export function ageOn(birthDate: string, date: string): number {
  const b = parseDate(birthDate);
  const t = parseDate(date);
  let age = t.y - b.y;
  if (t.m < b.m || (t.m === b.m && t.d < b.d)) age--;
  return age;
}

/** Âge précis en années décimales (pour la croissance). */
export function exactAgeOn(birthDate: string, date: string): number {
  const b = parseDate(birthDate);
  const t = parseDate(date);
  const ms = Date.UTC(t.y, t.m - 1, t.d) - Date.UTC(b.y, b.m - 1, b.d);
  return ms / (365.2425 * 24 * 3600 * 1000);
}

/** Ajoute des jours à une date ISO (AAAA-MM-JJ). */
export function addDays(iso: string, days: number): string {
  const { y, m, d } = parseDate(iso);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}
