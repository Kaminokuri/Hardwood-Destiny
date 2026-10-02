import type { SceneActor } from '@hd/engine';

/**
 * Couleurs des tenues par personnage : un choix purement graphique (thème), séparé du moteur.
 * La refonte graphique ne touchera que ce fichier et les feuilles de style.
 */
export const CAST_COLORS: Record<SceneActor['role'], { jersey: string; trim: string }> = {
  player: { jersey: '#7b3fe4', trim: '#ffc72c' },
  coach: { jersey: '#2f3542', trim: '#c9ced6' },
  parent: { jersey: '#3d6b8c', trim: '#dfe8ef' },
  mother: { jersey: '#a0526d', trim: '#f3dde5' },
  brother: { jersey: '#1f8a8a', trim: '#e2f5f5' },
  mentor: { jersey: '#111111', trim: '#e03a3e' },
  teammate: { jersey: '#7b3fe4', trim: '#ffc72c' },
  rival: { jersey: '#c8102e', trim: '#ffffff' },
  teacher: { jersey: '#4e7d4b', trim: '#e7f0e6' },
  friend: { jersey: '#2e6fd8', trim: '#dbe7fb' },
  trainer: { jersey: '#6b7280', trim: '#f4f4f5' },
  agent: { jersey: '#1c1c1c', trim: '#d4af37' },
  reporter: { jersey: '#b23a48', trim: '#fde2e4' },
};

/** Teinte de peau des silhouettes (avant la personnalisation de l'apparence). */
export const SKIN_TONE = '#b9794f';
