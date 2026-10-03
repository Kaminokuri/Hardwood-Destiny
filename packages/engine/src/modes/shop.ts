import { balance } from '@hd/data';
import type { GameState } from '../core/state';
import { clampRating, ATTRIBUTE_IDS } from '../player/attributes';

/** Avantages de carrière : un coup de pouce au départ (2 équipés au plus, jamais au Défi du jour). */
export const PERKS = [
  'scouted',
  'silver_spoon',
  'early_talent',
  'hidden_gem',
  'iron_body',
  'born_leader',
  'workhorse',
] as const;
export type PerkId = (typeof PERKS)[number];

/** Maillots : pure personnalisation, sans effet sur le jeu. */
export const JERSEYS = [
  'jersey_red',
  'jersey_green',
  'jersey_black',
  'jersey_gold',
  'jersey_white',
] as const;
export type JerseyId = (typeof JERSEYS)[number];

export const MAX_EQUIPPED_PERKS = 2;
export const MAX_STREAK_JOKERS = 2;

export type ShopItemId = PerkId | JerseyId | 'streak_joker';

/** Prix en jetons (réglables dans le fichier d'équilibre). */
export function priceOf(item: ShopItemId): number {
  return balance.shop.prices[item] ?? 0;
}

/** Applique les avantages équipés à une nouvelle carrière (modifie l'état en place). */
export function applyPerks(state: GameState, perks: readonly PerkId[]): void {
  const p = balance.shop.perks;
  for (const perk of perks.slice(0, MAX_EQUIPPED_PERKS)) {
    const attrs = state.player.attributes;
    switch (perk) {
      case 'scouted':
        state.status.reputation = Math.min(100, state.status.reputation + p.reputation);
        break;
      case 'silver_spoon':
        state.finances.cash += p.cash;
        break;
      case 'early_talent':
        for (const id of ATTRIBUTE_IDS) attrs[id] = clampRating(attrs[id] + p.allAttributes);
        break;
      case 'hidden_gem':
        state.player.hidden.potential = Math.min(99, state.player.hidden.potential + p.potential);
        break;
      case 'iron_body':
        state.player.hidden.injuryProneness = Math.max(
          0,
          state.player.hidden.injuryProneness - p.injuryProneness,
        );
        break;
      case 'born_leader':
        attrs.leadership = clampRating(attrs.leadership + p.mentalAttribute);
        break;
      case 'workhorse':
        attrs.workEthic = clampRating(attrs.workEthic + p.mentalAttribute);
        break;
    }
  }
}
