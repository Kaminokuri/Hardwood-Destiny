import {
  IRONMAN_SLOT,
  SaveError,
  deserialize,
  newGame,
  prepareTurn,
  serialize,
  type GameState,
  type Challenge,
  type Duel,
  type PerkId,
  type PlayerSetup,
  type SaveStorage,
} from '@hd/engine';
import { useCallback, useEffect, useState } from 'react';
import { content } from '../content';
import { APP_VERSION } from '../version';

export type SaveStatus =
  | { kind: 'loading' }
  | { kind: 'empty' }
  | { kind: 'ready'; state: GameState }
  | { kind: 'broken'; reason: SaveError['reason'] };

/**
 * Gère l'emplacement unique du mode Ironman : chaque nouvel état est sauvegardé
 * avant d'être affiché, pour qu'un rechargement ne permette jamais de revenir en arrière.
 */
export function useIronmanSave(storage: SaveStorage, slot: string = IRONMAN_SLOT) {
  const [status, setStatus] = useState<SaveStatus>({ kind: 'loading' });

  const commit = useCallback(
    async (state: GameState) => {
      await storage.write(slot, serialize(state));
      setStatus({ kind: 'ready', state });
    },
    [storage, slot],
  );

  useEffect(() => {
    let cancelled = false;
    storage
      .read(slot)
      .then(async (data) => {
        if (cancelled) return;
        if (data === undefined) {
          setStatus({ kind: 'empty' });
          return;
        }
        const loaded = deserialize(data);
        // Une sauvegarde migrée n'a pas encore de tour préparé.
        const prepared = prepareTurn(loaded, content);
        if (prepared !== loaded) await commit(prepared);
        else setStatus({ kind: 'ready', state: loaded });
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        if (error instanceof SaveError) setStatus({ kind: 'broken', reason: error.reason });
        else throw error;
      });
    return () => {
      cancelled = true;
    };
  }, [storage, slot, commit]);

  const startCareer = useCallback(
    async (
      setup: PlayerSetup,
      seed: string,
      options: {
        challenge?: Challenge;
        duel?: Duel;
        familiarity?: Record<string, number>;
        perks?: PerkId[];
      } = {},
    ) => {
      const state = newGame({
        setup,
        seed,
        gameVersion: APP_VERSION,
        now: new Date().toISOString(),
        ...(options.challenge ? { challenge: options.challenge } : {}),
        ...(options.duel ? { duel: options.duel } : {}),
        ...(options.familiarity ? { familiarity: options.familiarity } : {}),
        ...(options.perks?.length ? { perks: options.perks } : {}),
      });
      await commit(prepareTurn(state, content));
    },
    [commit],
  );

  const abandonCareer = useCallback(async () => {
    await storage.remove(slot);
    setStatus({ kind: 'empty' });
  }, [storage, slot]);

  return { status, startCareer, abandonCareer, commit };
}
