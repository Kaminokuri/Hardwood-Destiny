/**
 * Emojis d'habillage (depuis la 2.11.3) : un seul endroit pour les choisir, jamais dans les textes
 * traduits. Des objets et des symboles uniquement (aucun visage ni personnage). Toujours affichés
 * en décoration (aria-hidden), à côté d'un texte qui porte le sens.
 */
export const EMOJI = {
  // Pages et panneau de profil
  legends: '🏛️',
  badges: '🏅',
  quests: '🎯',
  shop: '🛒',
  tokens: '🪙',
  streak: '🔥',
  // Quêtes
  daily: '📅',
  weekly: '🗓️',
  legendary: '👑',
  // Boutique
  perks: '⚡',
  jerseys: '👕',
  upgrades: '🃏',
  // Badges
  platinum: '💎',
  locked: '🔒',
  // Création
  nationality: '🌍',
  position: '🏀',
  origin: '🧭',
  adolescence: '🌙',
  entourage: '🤝',
  dream: '⭐',
  recap: '🚀',
  // Bilan de saison et moments
  races: '🏁',
  world: '🌍',
  around: '🧩',
  moment: '🔥',
  traits: '✨',
  style: '🎯',
} as const;

/** Catégories de badges. */
export const BADGE_CATEGORY_EMOJI: Record<string, string> = {
  precocity: '🌱',
  awards: '🏅',
  titles: '🏆',
  performance: '📈',
  journey: '🧭',
  business: '💼',
  national: '🎽',
};

/** Avantages et objets de la boutique. */
export const SHOP_EMOJI: Record<string, string> = {
  scouted: '🔭',
  silver_spoon: '🥄',
  early_talent: '🌱',
  hidden_gem: '💎',
  iron_body: '🛡️',
  born_leader: '📣',
  workhorse: '💪',
  streak_joker: '🃏',
};

/** Parcours, adolescence, entourage et rêves (cartes de la création). */
export const CREATION_EMOJI: Record<string, string> = {
  academy: '🎓',
  pro_parent: '🏆',
  playground: '🏀',
  other_sport: '🎽',
  late_bloomer: '📏',
  pro_hygiene: '🥗',
  balanced: '⚖️',
  good_life: '🎉',
  family: '🏠',
  agent: '💼',
  crew: '🛹',
};

export const DREAM_EMOJI: Record<string, string> = {
  nba: '🏀',
  family: '🏡',
  national_team: '🎽',
  national_medal: '🥇',
  all_star: '⭐',
  nba_ring: '💍',
  euroleague: '🏆',
  fr_champion: '🏆',
  mvp: '👑',
};

/** Traits (2.7). */
export const TRAIT_EMOJI: Record<string, string> = {
  clutch: '⏱️',
  gym_rat: '🏋️',
  locker_leader: '📣',
  coach_pet: '📋',
  sharpshooter: '🎯',
  lockdown: '🧱',
  showman: '🎬',
  bad_boy: '💣',
  loyal: '🤝',
  globetrotter: '✈️',
  iron_man: '🛡️',
  fragile: '🩹',
  unmanageable: '🌪️',
};
