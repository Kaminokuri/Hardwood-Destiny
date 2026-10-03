import type { Role } from './types';
import { balance } from '@hd/data';

/** Minutes moyennes par match (32 minutes au lycée) selon le rôle. */
export const MINUTES_BY_ROLE: Record<Role, number> = {
  bench: 5,
  rotation: 13,
  starter: 24,
  star: 28,
};

/** Minutes par match chez les pros (48 minutes) : les stars jouent autour de 35 minutes. */
export const PRO_MINUTES_BY_ROLE: Record<Role, number> = {
  bench: 8,
  rotation: 18,
  starter: 30,
  star: 35,
};

/**
 * Rôle selon l'écart entre le joueur et l'effectif, corrigé par la confiance du coach
 * (une relation de +50 vaut 5 points de note).
 */
export function computeRole(overall: number, rosterRating: number, coachRelation: number): Role {
  const gap = overall - rosterRating + coachRelation / 10;
  if (gap >= balance.roles.star) return 'star';
  if (gap >= balance.roles.starter) return 'starter';
  if (gap >= balance.roles.rotation) return 'rotation';
  return 'bench';
}
