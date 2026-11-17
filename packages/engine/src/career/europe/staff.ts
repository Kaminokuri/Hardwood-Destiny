import { people, teams } from '@hd/data';
import { Rng } from '../../core/rng';
import { seasonStartYear } from '../../core/season';
import { drawName } from '../../player/identity';

/** Entraîneur d'un club : une personne réelle (données) ou un entraîneur généré. */
export type Coach = { personId: string } | { firstName: string; lastName: string };

/** Durée pendant laquelle un entraîneur réel reste en poste (après, le moteur en génère un). */
const REAL_TENURE = 3;
/** Un entraîneur généré reste en poste par cycles de cette durée. */
const GENERATED_TENURE = 3;

/**
 * Entraîneur d'un club français une saison donnée : le vrai entraîneur de la saison des données,
 * pendant quelques saisons, puis des entraîneurs générés (noms français), stables sur un cycle.
 */
export function clubCoach(clubId: string, season: string): Coach | undefined {
  const club = teams.find((t) => t.id === clubId);
  if (!club || club.location.country !== 'FR') return undefined;
  const year = seasonStartYear(season);
  const real = people.find((p) =>
    p.affiliations.some(
      (a) =>
        a.teamId === clubId &&
        a.role === 'head_coach' &&
        year >= seasonStartYear(a.season) &&
        year - seasonStartYear(a.season) < REAL_TENURE,
    ),
  );
  if (real) return { personId: real.id };
  const cycle = Math.floor(year / GENERATED_TENURE);
  return drawName('FR', club.location.region, Rng.fromSeed(`coach:${clubId}:${cycle}`));
}
