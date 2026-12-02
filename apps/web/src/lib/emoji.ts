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

/**
 * Emoji de thème d'une carte de choix (2.14), au-dessus de son titre : d'après le type de décision,
 * sinon d'après le lieu de la scène.
 */
export const DYNAMIC_EMOJI: Record<string, string> = {
  school_choice: '🎒',
  commitment: '✍️',
  transfer_portal: '🔁',
  free_agency: '💼',
  sponsor_offer: '🤝',
  youth_club_choice: '🏀',
  academy_offers: '🎓',
  euro_offers: '💼',
  loan_offers: '🔁',
  play_style: '🧬',
  nature: '🔥',
};

export const SCENE_EMOJI: Record<string, string> = {
  hs_gym: '🏀',
  school: '🎒',
  home: '🏠',
  street_court: '⛹',
  locker_room: '🧢',
  coach_office: '📋',
  hospital: '🩹',
  arena: '🏟️',
  press_room: '🎙️',
};

/** Emoji d'une carte : moment décisif, décision du calendrier, ou lieu de la scène. */
export function cardEmoji(event: {
  moment?: unknown;
  dynamic?: string | undefined;
  scene?: { location?: string | undefined } | undefined;
}): string {
  if (event.moment) return '🎯';
  if (event.dynamic && DYNAMIC_EMOJI[event.dynamic]) return DYNAMIC_EMOJI[event.dynamic]!;
  return SCENE_EMOJI[event.scene?.location ?? ''] ?? '🏀';
}

/** Natures du joueur (2.12), choisies au tout premier tour. */
export const NATURE_EMOJI: Record<string, string> = {
  gunslinger: '🎯',
  grinder: '🧱',
  floor_general: '🧭',
  soloist: '🌟',
};
