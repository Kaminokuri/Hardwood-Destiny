import { z } from 'zod';
import { EarnedTraitSchema } from './traits';
import { PlayStyleSchema } from './playStyle';
import type { Effect, EventOption, GameEvent } from '../events/schema';

/**
 * Caractère d'un choix (depuis la 2.7) : chaque option porte une étiquette, et le tempérament du
 * joueur est l'étiquette qu'il choisit le plus souvent.
 */
export const CHARACTER_TAGS = ['worker', 'bold', 'leader', 'loyal', 'star'] as const;
export const CharacterTagSchema = z.enum(CHARACTER_TAGS);
export type CharacterTag = z.infer<typeof CharacterTagSchema>;

/**
 * Nature du joueur (2.12) : choisie au début de la carrière. Elle sert certains esprits de choix et
 * en dessert d'autres : un test de réussite devient plus ou moins facile, un choix sans test donne
 * ou coûte un peu de moral.
 */
export const NATURES = ['gunslinger', 'grinder', 'floor_general', 'soloist'] as const;
export const NatureSchema = z.enum(NATURES);
export type Nature = z.infer<typeof NatureSchema>;

/** Familles de caractère que chaque nature sert, et celles qu'elle dessert. */
export const NATURE_AFFINITY: Record<Nature, { favors: CharacterTag[]; costs: CharacterTag[] }> = {
  gunslinger: { favors: ['bold'], costs: ['worker'] },
  grinder: { favors: ['worker'], costs: ['bold'] },
  floor_general: { favors: ['leader', 'loyal'], costs: ['star'] },
  soloist: { favors: ['star'], costs: ['leader', 'loyal'] },
};

/** Bonus (ou malus) de réussite d'un test quand l'esprit du choix sert (ou dessert) la nature. */
export const NATURE_CHANCE = 0.08;
/** Moral gagné (ou perdu) par un choix sans test, dans sa nature (ou à contre-nature). */
export const NATURE_MORALE = 3;

/** Mots d'esprit : une nuance par famille de caractère. */
export const SPIRITS = [
  'effort',
  'rigor',
  'patience',
  'all_in',
  'nerve',
  'instinct',
  'team',
  'example',
  'voice',
  'loyalty',
  'roots',
  'spotlight',
  'business',
  'ego',
] as const;
export const SpiritSchema = z.enum(SPIRITS);

/** Mots d'esprit de chaque famille de caractère (affichés au choix de la nature). */
export const FAMILY_SPIRITS: Record<CharacterTag, Spirit[]> = {
  worker: ['effort', 'rigor', 'patience'],
  bold: ['all_in', 'nerve', 'instinct'],
  leader: ['team', 'example', 'voice'],
  loyal: ['loyalty', 'roots'],
  star: ['spotlight', 'business', 'ego'],
};
export type Spirit = z.infer<typeof SpiritSchema>;
export type Stance = 'with' | 'against';

const NatureTallySchema = z.object({
  choices: z.number().int().min(0),
  happy: z.number().int().min(0),
});

export const PersonalitySchema = z.object({
  /** Nature choisie au début de la carrière (2.12). */
  nature: NatureSchema.optional(),
  /** Choix faits dans sa nature et à contre-nature, et combien ont bien tourné (2.12). */
  natureLog: z.object({ with: NatureTallySchema, against: NatureTallySchema }).optional(),
  /** Nombre de choix faits pour chaque caractère. */
  tags: z.partialRecord(CharacterTagSchema, z.number().int().min(0)),
  /** Discipline (0-100) : monte avec le travail, baisse avec les écarts ; joue sur la progression. */
  discipline: z.number().min(0).max(100),
  /** Identité de jeu, choisie vers 21 ans (2.7.0-broly.3). */
  style: PlayStyleSchema.optional(),
  /** Traits gagnés (2.7.0-broly.2), dans l'ordre. */
  traits: z.array(EarnedTraitSchema).optional(),
  /** Tests réussis en playoffs (vers le trait Clutch). */
  clutch: z.number().int().min(0).optional(),
  /** Écarts publics (image abîmée, clash avec le coach ou le vestiaire, scandale) : vers Bad boy. */
  scandals: z.number().int().min(0).optional(),
  /** Blessures longues : nombre de saisons terminées au moment de chacune. */
  injuries: z.array(z.number().int().min(0)).optional(),
});
export type Personality = z.infer<typeof PersonalitySchema>;

/** Nombre de choix étiquetés avant que le tempérament ne se dessine. */
export const TEMPERAMENT_MIN_CHOICES = 5;

/** Variation de la discipline à chaque choix, selon son caractère. */
const DISCIPLINE_STEP: Record<CharacterTag, number> = {
  worker: 4,
  loyal: 0,
  leader: 0,
  bold: -1,
  star: -4,
};

/** Discipline de départ selon l'adolescence (et un peu le parcours). */
export function initialDiscipline(adolescence: string, origin?: string): number {
  const base = adolescence === 'pro_hygiene' ? 65 : adolescence === 'good_life' ? 35 : 50;
  return base + (origin === 'academy' ? 5 : 0);
}

export function initialPersonality(adolescence: string, origin?: string): Personality {
  return { tags: {}, discipline: initialDiscipline(adolescence, origin) };
}

/** Effets d'une option, y compris ceux de la réussite d'un test. */
function allEffects(option: EventOption): Effect[] {
  return [...option.effects, ...option.onSuccess];
}

/**
 * Caractère d'une option : déclaré dans le contenu (`character`), sinon déduit de ses effets
 * (travail, prise de risque, vestiaire, fidélité, argent et image). Sans signal net, pas d'étiquette.
 */
export function characterOf(option: EventOption): CharacterTag | undefined {
  if (option.character) return option.character === 'none' ? undefined : option.character;
  const score: Record<CharacterTag, number> = { worker: 0, bold: 0, leader: 0, loyal: 0, star: 0 };
  for (const e of allEffects(option)) {
    if ('attribute' in e && e.delta > 0) {
      if (e.attribute === 'leadership') score.leader += 2;
      else if (e.attribute === 'workEthic') score.worker += 2;
      else score.worker += 1;
    } else if ('relation' in e) {
      if (e.delta > 0) {
        if (e.relation === 'teammates') score.leader += 2;
        else if (e.relation === 'teachers') score.worker += 1;
        else score.loyal += 2;
      } else if (e.relation === 'coach' || e.relation === 'teammates' || e.relation === 'family') {
        // Passer outre le coach, le vestiaire ou la famille : on pense d'abord à soi.
        score.star += 1;
      }
    } else if ('status' in e) {
      if (e.status === 'morale' && e.delta > 0) score.star += 0.75;
      if (e.status === 'reputation' && e.delta > 0) score.star += 1;
    } else if ('money' in e && e.money > 0) {
      score.star += 1.5;
    } else if ('image' in e && e.image > 0) {
      score.star += 2;
    } else if ('gpa' in e && e.gpa > 0) {
      score.worker += 1.5;
    } else if ('draftStock' in e && e.draftStock > 0) {
      score.bold += 1;
    } else if ('gameResult' in e) {
      // Prendre le match à son compte.
      score.bold += 1.5;
    }
  }
  // Un test difficile, c'est tenter sa chance.
  if (option.check && option.check.difficulty >= 58) score.bold += 2;
  else if (option.check) score.bold += 0.5;
  if (option.cost && option.cost > 0 && score.worker === 0) score.star += 1;
  let best: CharacterTag | undefined;
  let bestScore = 1.49;
  for (const tag of CHARACTER_TAGS) {
    if (score[tag] > bestScore) {
      best = tag;
      bestScore = score[tag];
    }
  }
  return best;
}

/** Enregistre le caractère d'un choix : compteur et discipline (qui revient doucement vers 50). */
export function recordCharacter(personality: Personality, tag: CharacterTag | undefined): void {
  personality.discipline += (50 - personality.discipline) * 0.04;
  if (tag) {
    personality.tags[tag] = (personality.tags[tag] ?? 0) + 1;
    personality.discipline += DISCIPLINE_STEP[tag];
  }
  personality.discipline = Math.round(Math.min(100, Math.max(0, personality.discipline)) * 10) / 10;
}

/** Tempérament : le caractère le plus souvent choisi, une fois assez de choix faits. */
export function temperamentOf(personality: Personality): CharacterTag | undefined {
  const total = CHARACTER_TAGS.reduce((sum, t) => sum + (personality.tags[t] ?? 0), 0);
  if (total < TEMPERAMENT_MIN_CHOICES) return undefined;
  let best: CharacterTag | undefined;
  let count = 0;
  for (const tag of CHARACTER_TAGS) {
    const n = personality.tags[tag] ?? 0;
    if (n > count) {
      best = tag;
      count = n;
    }
  }
  return best;
}

/** Progression selon la discipline : de ×0,85 (0) à ×1,15 (100), neutre à 50. */
export function disciplineMultiplier(discipline: number): number {
  return 0.85 + (discipline / 100) * 0.3;
}

/**
 * Le tempérament colore la carrière : un événement dont les options lui ressemblent sort plus
 * souvent (jusqu'à +50 %).
 */
export function temperamentAffinity(
  event: GameEvent,
  temperament: CharacterTag | undefined,
): number {
  if (!temperament || event.options.length === 0) return 1;
  const share =
    event.options.filter((o) => characterOf(o) === temperament).length / event.options.length;
  return 1 + 0.5 * share;
}

/** Position d'une famille de caractère face à une nature : servie, desservie, ou sans effet. */
export function stanceOf(nature: Nature | undefined, family: CharacterTag): Stance | undefined {
  if (!nature) return undefined;
  if (NATURE_AFFINITY[nature].favors.includes(family)) return 'with';
  if (NATURE_AFFINITY[nature].costs.includes(family)) return 'against';
  return undefined;
}

/** Mot d'esprit d'une option, dans sa famille de caractère, selon ce qu'elle engage. */
export function spiritWord(option: EventOption, family: CharacterTag): Spirit {
  const effects = allEffects(option);
  const has = (test: (e: Effect) => boolean) => effects.some(test);
  switch (family) {
    case 'worker':
      if (option.check) return 'effort';
      if (has((e) => 'gpa' in e || ('relation' in e && e.relation === 'teachers'))) return 'rigor';
      return 'patience';
    case 'bold':
      if (has((e) => 'relation' in e && e.relation === 'coach' && e.delta < 0)) return 'nerve';
      if (!option.check) return 'nerve';
      return option.onSuccess.some((e) => 'gameResult' in e) ? 'instinct' : 'all_in';
    case 'leader':
      if (has((e) => 'attribute' in e && e.attribute === 'leadership' && e.delta > 0))
        return 'example';
      if (has((e) => 'relation' in e && e.relation === 'teammates' && e.delta > 0)) return 'team';
      return 'voice';
    case 'loyal':
      return has((e) => 'relation' in e && e.relation === 'family' && e.delta > 0)
        ? 'roots'
        : 'loyalty';
    case 'star':
      if (has((e) => 'money' in e && e.money > 0)) return 'business';
      if (has((e) => 'image' in e || ('status' in e && e.status === 'reputation')))
        return 'spotlight';
      return 'ego';
  }
}

/** Compte un choix fait dans sa nature (ou à contre-nature), et s'il a bien tourné. */
export function recordNature(personality: Personality, stance: Stance, happy: boolean): void {
  const log = personality.natureLog ?? {
    with: { choices: 0, happy: 0 },
    against: { choices: 0, happy: 0 },
  };
  log[stance].choices += 1;
  if (happy) log[stance].happy += 1;
  personality.natureLog = log;
}
