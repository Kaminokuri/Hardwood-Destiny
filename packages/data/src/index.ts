import type { z } from 'zod';
import nbaFile from '../nations/us/nba.json';
import gLeagueFile from '../nations/us/g_league.json';
/** Clubs européens, rangés par nation (même ordre que la base réelle d'origine). */
import frClubsFile from '../nations/fr/clubs.json';
import esClubsFile from '../nations/es/clubs.json';
import grClubsFile from '../nations/gr/clubs.json';
import trClubsFile from '../nations/tr/clubs.json';
import ltClubsFile from '../nations/lt/clubs.json';
import rsClubsFile from '../nations/rs/clubs.json';
import aeClubsFile from '../nations/ae/clubs.json';
import ilClubsFile from '../nations/il/clubs.json';
import deClubsFile from '../nations/de/clubs.json';
import itClubsFile from '../nations/it/clubs.json';
import realNames from '../packs/real/names.json';
import nationsFile from '../nations/nations.json';
import usNamesFile from '../nations/us/names.json';
import usPlacesFile from '../nations/us/places.json';
import usHighSchoolsFile from '../nations/us/high_schools.json';
import usCollegesFile from '../nations/us/colleges.json';
import frNamesFile from '../nations/fr/names.json';
import frPlacesFile from '../nations/fr/places.json';
import brandsFile from '../brands/brands.json';
import frPeopleFile from '../nations/fr/people.json';
import balanceFile from '../balance/balance.json';
import {
  BalanceSchema,
  BrandsFileSchema,
  NamePackSchema,
  TeamsFileSchema,
  CollegesFileSchema,
  HighSchoolsFileSchema,
  NamesFileSchema,
  PeopleFileSchema,
  NationsFileSchema,
  PlacesFileSchema,
  type Balance,
  type Brand,
  type College,
  type HighSchool,
  type NamePack,
  type NationEntry,
  type Names,
  type Person,
  type Places,
  type Team,
} from './schemas';

export * from './schemas';

/** Valide un fichier de données au chargement : une erreur de saisie est signalée clairement. */
function load<S extends z.ZodType>(schema: S, data: unknown, file: string): z.infer<S> {
  const result = schema.safeParse(data);
  if (!result.success) {
    const issues = result.error.issues
      .map((issue) => `  - ${issue.path.join('.')} : ${issue.message}`)
      .join('\n');
    throw new Error(`Données invalides dans ${file} :\n${issues}`);
  }
  return result.data;
}

const nba = load(TeamsFileSchema, nbaFile, 'nations/us/nba.json');

const gLeague = load(TeamsFileSchema, gLeagueFile, 'nations/us/g_league.json');

const clubFiles: [string, unknown][] = [
  ['fr', frClubsFile],
  ['es', esClubsFile],
  ['gr', grClubsFile],
  ['tr', trClubsFile],
  ['lt', ltClubsFile],
  ['rs', rsClubsFile],
  ['ae', aeClubsFile],
  ['il', ilClubsFile],
  ['de', deClubsFile],
  ['it', itClubsFile],
];
const europe = {
  teams: clubFiles.flatMap(
    ([code, file]) => load(TeamsFileSchema, file, `nations/${code}/clubs.json`).teams,
  ),
};

/** Équipes professionnelles : NBA (30), G League (31) et clubs européens. */
export const teams: readonly Team[] = [...nba.teams, ...gLeague.teams, ...europe.teams];

/** Réglages d'équilibre (difficulté), dans balance/balance.json. */
export const balance: Balance = load(BalanceSchema, balanceFile, 'balance/balance.json');

/** Marques partenaires (sponsors). */
export const brands: readonly Brand[] = load(
  BrandsFileSchema,
  brandsFile,
  'brands/brands.json',
).brands;

/** Nom d'une marque : « Nike ». */
export function brandName(id: string): string {
  return names.brands[id] ?? id;
}

/** Nations proposées à la création (les autres arriveront dans de futures versions). */
export const nations: readonly NationEntry[] = load(
  NationsFileSchema,
  nationsFile,
  'nations/nations.json',
).nations;

export interface NationData {
  names: Names;
  places: Places;
  /** Programmes de lycée reconnus (les lycées locaux sont générés par le moteur). */
  highSchools: HighSchool[];
  /** Universités (NCAA Division I) et leurs conférences. */
  colleges: College[];
  conferences: { id: string; tier: College['tier'] }[];
}

/**
 * Données propres à chaque nation jouable. Ajouter une nation = créer son dossier
 * (names.json, places.json…) et l'enregistrer ici.
 */
function usColleges(): Pick<NationData, 'colleges' | 'conferences'> {
  const file = load(CollegesFileSchema, usCollegesFile, 'nations/us/colleges.json');
  return { colleges: file.colleges, conferences: file.conferences };
}

const nationData: Record<string, NationData> = {
  US: {
    names: load(NamesFileSchema, usNamesFile, 'nations/us/names.json'),
    places: load(PlacesFileSchema, usPlacesFile, 'nations/us/places.json'),
    highSchools: load(HighSchoolsFileSchema, usHighSchoolsFile, 'nations/us/high_schools.json')
      .schools,
    ...usColleges(),
  },
  // France : les lycées et universités américains restent ceux des États-Unis (voir hostNation).
  FR: {
    names: load(NamesFileSchema, frNamesFile, 'nations/fr/names.json'),
    places: load(PlacesFileSchema, frPlacesFile, 'nations/fr/places.json'),
    highSchools: [],
    colleges: [],
    conferences: [],
  },
};

/** Nation dont les données existent : le moteur sait y faire vivre une carrière. */
export function hasNationData(code: string): boolean {
  return code in nationData;
}

/** Nation proposée aux joueurs : ses données existent et elle est publiée (nations.json). */
export function isPlayableNation(code: string): boolean {
  return nations.some((n) => n.code === code && n.playable) && hasNationData(code);
}

export function getNationData(code: string): NationData {
  const data = nationData[code];
  if (!data) throw new Error(`Nation non jouable : ${code}`);
  return data;
}

/** Personnes réelles (entraîneurs, agents, dirigeants…), sans nom : les noms sont dans le pack. */
export const people: readonly Person[] = load(
  PeopleFileSchema,
  frPeopleFile,
  'nations/fr/people.json',
).people;

/** Nom complet d'une personne réelle : « Tony Parker ». */
export function personName(id: string): string {
  const entry = names.people[id];
  return entry ? `${entry.first} ${entry.last}` : id;
}

/** Pack de noms actif. Changer de pack = changer cette ligne. */
export const names: NamePack = load(NamePackSchema, realNames, 'packs/real/names.json');

export function getTeam(id: string): Team {
  const team = teams.find((t) => t.id === id);
  if (!team) throw new Error(`Équipe inconnue : ${id}`);
  return team;
}

/** Nom complet affiché : « Boston Celtics ». */
export function teamDisplayName(id: string): string {
  const entry = names.teams[id];
  if (!entry) throw new Error(`Nom manquant pour l'équipe ${id}`);
  return entry.city ? `${entry.city} ${entry.name}` : entry.name;
}

/** Nom d'une ville à partir de son identifiant (ex. « in.gary » → « Gary »). */
export function cityName(nation: string, cityId: string): string {
  for (const region of getNationData(nation).places.regions) {
    const city = region.cities.find((c) => c.id === cityId);
    if (city) return city.name;
  }
  throw new Error(`Ville inconnue : ${cityId}`);
}
