import { SCHEMA_VERSION } from '../core/state';
import { SaveError } from './errors';

type RawState = { meta?: { schemaVersion?: unknown } } & Record<string, unknown>;
type Migration = (state: RawState) => RawState;

/**
 * Migrations d'un format de sauvegarde vers le suivant, indexées par version de départ.
 * `null` : aucune migration possible (les sauvegardes de cette version ne peuvent pas être reprises).
 */
const MIGRATIONS: Record<number, Migration | null> = {
  // 0.1 → 0.2 : la sauvegarde 0.1 ne contient pas encore de joueur.
  1: null,
  // 0.2 → 0.3 : nouvelle création (nationalité, lieu de naissance, style de vie, entourage).
  2: null,
};

export function migrate(raw: RawState): RawState {
  let version = raw.meta?.schemaVersion;
  if (typeof version !== 'number') {
    throw new SaveError('Version de sauvegarde inconnue', 'invalid');
  }
  let state = raw;
  while (version < SCHEMA_VERSION) {
    const migration = MIGRATIONS[version];
    if (!migration) {
      throw new SaveError('Sauvegarde créée avec une version trop ancienne du jeu', 'obsolete');
    }
    state = migration(state);
    version++;
  }
  return state;
}
