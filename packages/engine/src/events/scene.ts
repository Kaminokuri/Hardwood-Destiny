import type { GameState } from '../core/state';
import type { CastRole, GameEvent } from './schema';

/** Un personnage à l'écran : le joueur ou un membre de son entourage, avec sa morphologie. */
export interface SceneActor {
  role: 'player' | CastRole;
  heightCm: number;
  weightKg: number;
  /** Nom affiché (le prénom du joueur ; les autres sont nommés par leur rôle). */
  name?: string;
}

/**
 * Description d'une scène, indépendante du rendu : le rendu 2D actuel et le futur rendu 3D
 * reçoivent exactement les mêmes informations.
 */
export interface SceneDescriptor {
  location: GameEvent['scene']['location'];
  mood: GameEvent['scene']['mood'];
  actors: SceneActor[];
  /** Nation du joueur : les personnages se nomment selon le pays (éducateur plutôt que coach AAU). */
  nation: string;
}

/** Morphologie des personnages secondaires (en attendant de vrais personnages générés). */
const CAST_BODY: Record<CastRole, { heightCm: number; weightKg: number }> = {
  coach: { heightCm: 185, weightKg: 92 },
  parent: { heightCm: 180, weightKg: 85 },
  mother: { heightCm: 168, weightKg: 64 },
  brother: { heightCm: 196, weightKg: 92 },
  mentor: { heightCm: 183, weightKg: 90 },
  teammate: { heightCm: 185, weightKg: 75 },
  rival: { heightCm: 183, weightKg: 70 },
  teacher: { heightCm: 170, weightKg: 66 },
  friend: { heightCm: 175, weightKg: 64 },
  trainer: { heightCm: 180, weightKg: 82 },
  agent: { heightCm: 178, weightKg: 80 },
  reporter: { heightCm: 168, weightKg: 60 },
};

export function describeScene(state: GameState, scene: GameEvent['scene']): SceneDescriptor {
  const { body, identity } = state.player;
  const actors: SceneActor[] = [
    { role: 'player', heightCm: body.heightCm, weightKg: body.weightKg, name: identity.firstName },
  ];
  // La « famille » d'un joueur élevé par sa mère seule, c'est sa mère.
  const role =
    scene.with === 'parent' && identity.entourage === 'single_mother' ? 'mother' : scene.with;
  if (role) actors.push({ role, ...CAST_BODY[role] });
  return {
    location: scene.location,
    mood: scene.mood,
    actors,
    nation: state.player.identity.nationality,
  };
}
