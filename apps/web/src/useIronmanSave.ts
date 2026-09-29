import {
  IRONMAN_SLOT,
  SaveError,
  deserialize,
  newGame,
  randomSeed,
  serialize,
  type GameState,
  type PlayerSetup,
  type SaveStorage,
} from '@hd/engine';
import { useCallback, useEffect, useState } from 'react';
import { APP_VERSION } from './version';

export type SaveStatus =
  | { kind: 'loading' }
  | { kind: 'empty' }
  | { kind: 'ready'; state: GameState }
  | { kind: 'broken'; reason: SaveError['reason'] };

/** Gère l'emplacement unique du mode Ironman. */
export function useIronmanSave(storage: SaveStorage) {
  const [status, setStatus] = useState<SaveStatus>({ kind: 'loading' });

  useEffect(() => {
    let cancelled = false;
    storage
      .read(IRONMAN_SLOT)
      .then((data) => {
        if (cancelled) return;
        setStatus(
          data === undefined ? { kind: 'empty' } : { kind: 'ready', state: deserialize(data) },
        );
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        if (error instanceof SaveError) setStatus({ kind: 'broken', reason: error.reason });
        else throw error;
      });
    return () => {
      cancelled = true;
    };
  }, [storage]);

  const startCareer = useCallback(
    async (setup: PlayerSetup) => {
      const state = newGame({
        setup,
        seed: randomSeed(Math.random),
        gameVersion: APP_VERSION,
        now: new Date().toISOString(),
      });
      await storage.write(IRONMAN_SLOT, serialize(state));
      setStatus({ kind: 'ready', state });
    },
    [storage],
  );

  const abandonCareer = useCallback(async () => {
    await storage.remove(IRONMAN_SLOT);
    setStatus({ kind: 'empty' });
  }, [storage]);

  return { status, startCareer, abandonCareer };
}
