import { getNationData } from '@hd/data';
import { Rng } from '../core/rng';

export interface BirthPlace {
  /** Code de la région (État américain…). */
  region: string;
  cityId: string;
}

export interface GeneratedIdentity {
  firstName: string;
  lastName: string;
  birthPlace: BirthPlace;
  hand: 'right' | 'left';
}

/** Part de gauchers dans la population. */
const LEFT_HANDED_RATE = 0.1;

/**
 * Lieu de naissance pondéré par la population : région (État…), puis ville. Les viviers du basket
 * (Antilles, La Réunion…) sont surpondérés par leur `basketFactor`.
 */
export function drawBirthPlace(nation: string, rng: Rng): BirthPlace {
  const { places } = getNationData(nation);
  const region = rng.weighted(
    places.regions.map((r) => ({ value: r, weight: r.population * (r.basketFactor ?? 1) })),
  );
  const city = rng.weighted(region.cities.map((c) => ({ value: c, weight: c.population })));
  return { region: region.code, cityId: city.id };
}

/**
 * Prénom et nom cohérents : on tire d'abord une origine selon la démographie de la grande région,
 * puis un prénom et un nom de cette même origine. L'origine n'est pas conservée.
 */
export function drawName(
  nation: string,
  regionCode: string,
  rng: Rng,
): { firstName: string; lastName: string } {
  const { names, places } = getNationData(nation);
  const bigRegion = places.regions.find((r) => r.code === regionCode)?.region;
  const weights = bigRegion ? names.originWeightsByRegion[bigRegion] : undefined;
  if (!weights) throw new Error(`Aucune répartition démographique pour ${nation}/${regionCode}`);
  const origin = rng.weighted(
    Object.entries(weights).map(([value, weight]) => ({ value, weight })),
  );
  const lists = names.origins[origin]!;
  const pick = (list: { name: string; weight: number }[]) =>
    rng.weighted(list.map((e) => ({ value: e.name, weight: e.weight })));
  return { firstName: pick(lists.firstNames), lastName: pick(lists.lastNames) };
}

/**
 * Identité complète, déterministe pour une graine donnée. `nameAttempt` permet de relancer
 * uniquement le nom, sans changer le lieu de naissance.
 */
export function rollIdentity(nation: string, seed: string, nameAttempt = 0): GeneratedIdentity {
  const placeRng = Rng.fromSeed(`${seed}:birthplace`);
  const birthPlace = drawBirthPlace(nation, placeRng);
  const hand = placeRng.chance(LEFT_HANDED_RATE) ? 'left' : 'right';
  const name = drawName(nation, birthPlace.region, Rng.fromSeed(`${seed}:name:${nameAttempt}`));
  return { ...name, birthPlace, hand };
}

export function isValidBirthPlace(nation: string, place: BirthPlace): boolean {
  const region = getNationData(nation).places.regions.find((r) => r.code === place.region);
  return region?.cities.some((c) => c.id === place.cityId) ?? false;
}
