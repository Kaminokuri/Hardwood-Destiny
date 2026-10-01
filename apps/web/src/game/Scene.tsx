import type { CastRole, GameState } from '@hd/engine';
import { useTranslation } from 'react-i18next';
import { PlayerFigure } from '../components/PlayerFigure';

interface SceneProps {
  state: GameState;
  location: string;
  mood: string;
  with?: CastRole;
}

/** Tenue et taille des personnages secondaires (en attendant les vrais personnages et la 3D). */
const CAST_LOOK: Record<
  CastRole,
  { jersey: string; trim: string; heightCm: number; weightKg: number }
> = {
  coach: { jersey: '#2f3542', trim: '#c9ced6', heightCm: 185, weightKg: 92 },
  parent: { jersey: '#3d6b8c', trim: '#dfe8ef', heightCm: 180, weightKg: 85 },
  mother: { jersey: '#a0526d', trim: '#f3dde5', heightCm: 168, weightKg: 64 },
  brother: { jersey: '#1f8a8a', trim: '#e2f5f5', heightCm: 196, weightKg: 92 },
  mentor: { jersey: '#111111', trim: '#e03a3e', heightCm: 183, weightKg: 90 },
  teammate: { jersey: '#7b3fe4', trim: '#ffc72c', heightCm: 185, weightKg: 75 },
  rival: { jersey: '#c8102e', trim: '#ffffff', heightCm: 183, weightKg: 70 },
  teacher: { jersey: '#4e7d4b', trim: '#e7f0e6', heightCm: 170, weightKg: 66 },
  friend: { jersey: '#2e6fd8', trim: '#dbe7fb', heightCm: 175, weightKg: 64 },
  trainer: { jersey: '#6b7280', trim: '#f4f4f5', heightCm: 180, weightKg: 82 },
  agent: { jersey: '#1c1c1c', trim: '#d4af37', heightCm: 178, weightKg: 80 },
  reporter: { jersey: '#b23a48', trim: '#fde2e4', heightCm: 168, weightKg: 60 },
};

/**
 * Scène 2D : un décor selon le lieu, le joueur et au plus un autre personnage.
 * La future scène 3D recevra exactement les mêmes informations.
 */
export function Scene({ state, location, mood, with: requested }: SceneProps) {
  const { t } = useTranslation();
  const { body, identity } = state.player;
  // La « famille » d'un joueur élevé par sa mère seule, c'est sa mère.
  const role =
    requested === 'parent' && identity.entourage === 'single_mother' ? 'mother' : requested;
  const look = role ? CAST_LOOK[role] : undefined;

  return (
    <div className={`scene scene-${location} mood-${mood}`}>
      <div className="scene-cast">
        <figure className="scene-actor">
          <PlayerFigure heightCm={body.heightCm} weightKg={body.weightKg} />
          <figcaption>{identity.firstName}</figcaption>
        </figure>
        {role && look && (
          <figure className="scene-actor">
            <PlayerFigure
              heightCm={look.heightCm}
              weightKg={look.weightKg}
              jerseyColor={look.jersey}
              trimColor={look.trim}
            />
            <figcaption>{t(`cast.${role}`)}</figcaption>
          </figure>
        )}
      </div>
    </div>
  );
}
