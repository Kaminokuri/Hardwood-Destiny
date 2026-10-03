import {
  PROFILE_SLOT,
  ProfileSchema,
  emptyProfile,
  recordCareer,
  rememberEvents,
  type GameState,
  type Profile,
  type SaveStorage,
} from '@hd/engine';
import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Profil persistant (carrières terminées, record, badges), à part de la sauvegarde Ironman :
 * abandonner ou recommencer une carrière ne l'efface pas.
 */
export function useProfile(storage: SaveStorage) {
  const [profile, setProfile] = useState<Profile>(emptyProfile);
  const current = useRef(profile);

  useEffect(() => {
    let cancelled = false;
    void storage.read(PROFILE_SLOT).then((data) => {
      if (cancelled || data === undefined) return;
      try {
        const parsed = ProfileSchema.safeParse(JSON.parse(data));
        if (parsed.success) {
          current.current = parsed.data;
          setProfile(parsed.data);
        }
      } catch {
        // Profil illisible : on repart d'un profil vide plutôt que de bloquer le jeu.
      }
    });
    return () => {
      cancelled = true;
    };
  }, [storage]);

  /** Enregistre une carrière terminée (sans effet si elle l'est déjà). */
  const record = useCallback(
    async (state: GameState) => {
      const next = recordCareer(current.current, state, new Date().toISOString().slice(0, 10));
      if (next === current.current) return;
      current.current = next;
      setProfile(next);
      await storage.write(PROFILE_SLOT, JSON.stringify(next));
    },
    [storage],
  );

  /** Mémorise les événements d'une carrière qui disparaît sans être terminée (écrasée, abandonnée). */
  const remember = useCallback(
    async (state: GameState): Promise<Profile> => {
      const next = rememberEvents(current.current, state);
      if (next !== current.current) {
        current.current = next;
        setProfile(next);
        await storage.write(PROFILE_SLOT, JSON.stringify(next));
      }
      return next;
    },
    [storage],
  );

  /** Applique une transformation pure au profil (boutique, quêtes, série) et la sauvegarde. */
  const update = useCallback(
    async (transform: (profile: Profile) => Profile) => {
      const next = transform(current.current);
      if (next === current.current) return;
      current.current = next;
      setProfile(next);
      await storage.write(PROFILE_SLOT, JSON.stringify(next));
    },
    [storage],
  );

  return { profile, record, remember, update };
}
