import { INITIAL_STATUS, initialRelations } from '../core/initial';
import { SCHEMA_VERSION } from '../core/state';
import type { Entourage } from '../player/player';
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
  // 0.3 → 0.4 : ajout des jauges, relations, drapeaux et de l'historique des choix.
  3: (state) => {
    const player = state.player as { identity: { entourage: Entourage } };
    const clock = state.clock as Record<string, unknown>;
    return {
      ...state,
      meta: { ...(state.meta as object), schemaVersion: 4 },
      clock: { ...clock, calendarIndex: 0, turnInStep: 0 },
      status: { ...INITIAL_STATUS },
      relations: initialRelations(player.identity.entourage),
      flags: [],
      story: { seen: {}, queue: [] },
      log: [],
    };
  },
  // 0.4 → 0.5 : vraies saisons. La présaison passe de 8 à 2 tours : une carrière avancée
  // reprend au début de la saison régulière, avec ses choix et souvenirs intacts.
  4: (state) => {
    const clock = state.clock as { turnInStep: number; calendarIndex: number };
    const inRegularSeason = clock.calendarIndex > 0 || clock.turnInStep >= 2;
    return {
      ...state,
      meta: { ...(state.meta as object), schemaVersion: 5 },
      clock: {
        ...clock,
        calendarIndex: inRegularSeason ? 1 : 0,
        turnInStep: inRegularSeason ? 0 : clock.turnInStep,
      },
      career: { seasons: [] },
      // Plus de « fin de contenu » : un nouveau tour sera préparé.
      pending: state.pending === null ? undefined : state.pending,
    };
  },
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
