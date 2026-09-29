import type { z } from 'zod';
import nbaFile from '../teams/nba.json';
import realNames from '../packs/real/names.json';
import usStatesFile from '../geo/us-states.json';
import {
  NamePackSchema,
  TeamsFileSchema,
  UsStatesFileSchema,
  type NamePack,
  type Team,
  type UsState,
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

const nba = load(TeamsFileSchema, nbaFile, 'teams/nba.json');

export const teams: readonly Team[] = [...nba.teams];

/** Les 50 États + DC. Les noms affichés sont dans les traductions (espace « geo »). */
export const usStates: readonly UsState[] = load(
  UsStatesFileSchema,
  usStatesFile,
  'geo/us-states.json',
).states;

export function isUsState(code: string): boolean {
  return usStates.some((s) => s.code === code);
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
  return `${entry.city} ${entry.name}`;
}
