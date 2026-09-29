import { z } from 'zod';

/** Attributs du joueur (0-99), regroupés comme dans la fiche. */
export const ATTRIBUTE_GROUPS = {
  shooting: ['closeShot', 'midRange', 'threePoint', 'freeThrow'],
  offense: ['finishing', 'dunk', 'ballHandling', 'passing', 'postMoves'],
  defense: ['perimeterD', 'interiorD', 'steal', 'block'],
  rebounding: ['offReb', 'defReb'],
  physical: ['speed', 'acceleration', 'vertical', 'strength', 'stamina'],
  mental: ['basketballIQ', 'composure', 'workEthic', 'leadership'],
} as const;

export type AttributeGroup = keyof typeof ATTRIBUTE_GROUPS;
export type AttributeId = (typeof ATTRIBUTE_GROUPS)[AttributeGroup][number];

export const ATTRIBUTE_IDS = Object.values(ATTRIBUTE_GROUPS).flat() as AttributeId[];

export const ATTRIBUTE_MIN = 0;
export const ATTRIBUTE_MAX = 99;

const Rating = z.number().int().min(ATTRIBUTE_MIN).max(ATTRIBUTE_MAX);

export const AttributesSchema = z.object(
  Object.fromEntries(ATTRIBUTE_IDS.map((id) => [id, Rating])) as Record<AttributeId, typeof Rating>,
);
export type Attributes = Record<AttributeId, number>;

export function clampRating(value: number): number {
  return Math.min(ATTRIBUTE_MAX, Math.max(ATTRIBUTE_MIN, Math.round(value)));
}
