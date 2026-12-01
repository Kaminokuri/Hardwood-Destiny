import { z } from 'zod';
import type { AttributeId, Attributes } from './attributes';

/**
 * Identité de jeu (depuis la 2.7) : choisie vers 21 ans parmi trois propositions qui collent au
 * profil du joueur. Elle oriente ses statistiques en match, sa progression et ses événements.
 */
export const PLAY_STYLES = [
  'shooter',
  'playmaker',
  'slasher',
  'post',
  'stopper',
  'all_round',
] as const;
export const PlayStyleSchema = z.enum(PLAY_STYLES);
export type PlayStyle = z.infer<typeof PlayStyleSchema>;

/** Attributs qui définissent chaque identité (et progressent plus vite une fois choisie). */
export const STYLE_ATTRIBUTES: Record<PlayStyle, readonly AttributeId[]> = {
  shooter: ['threePoint', 'midRange', 'freeThrow'],
  playmaker: ['passing', 'ballHandling', 'basketballIQ'],
  slasher: ['finishing', 'dunk', 'acceleration'],
  post: ['postMoves', 'strength', 'defReb'],
  stopper: ['perimeterD', 'interiorD', 'steal'],
  all_round: ['passing', 'defReb', 'perimeterD', 'midRange'],
};

/** Âge à partir duquel l'identité se choisit. */
export const PLAY_STYLE_AGE = 21;

export const PlayStyleChoiceSchema = z.object({
  id: z.enum(['a', 'b', 'c']),
  style: PlayStyleSchema,
});
export type PlayStyleChoice = z.infer<typeof PlayStyleChoiceSchema>;

/** Note d'un profil pour une identité : moyenne de ses attributs clés. */
function fit(attributes: Attributes, style: PlayStyle): number {
  const ids = STYLE_ATTRIBUTES[style];
  const mean = ids.reduce((sum, id) => sum + attributes[id], 0) / ids.length;
  // Le couteau suisse se mérite par l'équilibre : un gros écart entre ses qualités le pénalise.
  if (style !== 'all_round') return mean;
  const spread =
    Math.max(...ids.map((id) => attributes[id])) - Math.min(...ids.map((id) => attributes[id]));
  return mean - spread / 6;
}

/** Les trois identités qui collent le mieux au profil, la meilleure en premier. */
export function playStyleChoices(attributes: Attributes): PlayStyleChoice[] {
  const ranked = [...PLAY_STYLES].sort((a, b) => fit(attributes, b) - fit(attributes, a));
  return ranked.slice(0, 3).map((style, i) => ({ id: (['a', 'b', 'c'] as const)[i]!, style }));
}

/** Gain immédiat sur les attributs clés au moment du choix. */
export const STYLE_BONUS = 2;
/** Progression plus rapide des attributs clés de l'identité. */
export const STYLE_PROGRESS = 1.3;

/** Effets de l'identité sur la feuille de match (facteurs appliqués par la simulation). */
export interface StyleModifiers {
  usage: number;
  threeShare: number;
  ftRate: number;
  twoPct: number;
  reb: number;
  ast: number;
  stl: number;
  blk: number;
}

const NEUTRAL: StyleModifiers = {
  usage: 1,
  threeShare: 0,
  ftRate: 1,
  twoPct: 0,
  reb: 1,
  ast: 1,
  stl: 1,
  blk: 1,
};

const MODIFIERS: Record<PlayStyle, Partial<StyleModifiers>> = {
  shooter: { usage: 1.05, threeShare: 0.15 },
  playmaker: { usage: 0.95, ast: 1.2 },
  slasher: { usage: 1.05, threeShare: -0.06, ftRate: 1.35, twoPct: 0.02 },
  post: { threeShare: -0.08, ftRate: 1.15, reb: 1.2, blk: 1.15 },
  stopper: { usage: 0.92, stl: 1.25, blk: 1.15 },
  all_round: { reb: 1.08, ast: 1.08, stl: 1.08 },
};

export function styleModifiers(style: PlayStyle | undefined): StyleModifiers {
  return style ? { ...NEUTRAL, ...MODIFIERS[style] } : NEUTRAL;
}
