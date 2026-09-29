import type { Attributes, AttributeId } from './attributes';
import { OVERALL_WEIGHTS, type Position } from './positions';

/** Note générale (0-99) selon le poste. */
export function overallRating(attributes: Attributes, position: Position): number {
  const weights = Object.entries(OVERALL_WEIGHTS[position]) as [AttributeId, number][];
  const total = weights.reduce((sum, [, w]) => sum + w, 0);
  const score = weights.reduce((sum, [id, w]) => sum + attributes[id] * w, 0) / total;
  return Math.round(score);
}
