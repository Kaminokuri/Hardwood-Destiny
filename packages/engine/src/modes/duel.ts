import { z } from 'zod';
import type { GameState } from '../core/state';
import type { PlayerSetup } from '../player/player';

/**
 * Défi entre amis : une carrière partagée en fin de partie. L'ami repart du même joueur et de la
 * même graine (sans avantages de boutique ni mémoire des carrières passées) et tente de battre le
 * score de celui qui l'a défié.
 */
export const DuelSchema = z.object({
  /** Nom du joueur créé par l'auteur du défi (« Brody Johnson »). */
  from: z.string().min(1).max(60),
  /** Points de carrière à battre. */
  score: z.number().int().min(0),
  /** Héritage obtenu par l'auteur du défi (clé de traduction). */
  legacy: z.string().max(30).optional(),
});
export type Duel = z.infer<typeof DuelSchema>;

/** Choix de création d'un joueur, pour rejouer exactement le même départ. */
export function duelSetup(state: GameState): PlayerSetup {
  const { identity, position } = state.player;
  return {
    nationality: identity.nationality,
    position: position.primary,
    origin: identity.origin,
    adolescence: identity.adolescence,
    entourage: identity.entourage,
    // Une carrière d'avant la 2.4 n'a pas de rêve : l'ami n'en a pas non plus (même règle de score).
    ...(identity.dream ? { dream: identity.dream } : {}),
    identity: {
      firstName: identity.firstName,
      lastName: identity.lastName,
      birthPlace: identity.birthPlace,
      hand: identity.hand,
    },
  };
}

/** Résultat d'un défi : le score de la carrière face au score à battre. */
export function duelOutcome(score: number, duel: Duel): 'won' | 'tied' | 'lost' {
  return score > duel.score ? 'won' : score === duel.score ? 'tied' : 'lost';
}
