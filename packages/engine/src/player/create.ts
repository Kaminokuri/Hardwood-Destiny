import type { Rng } from '../core/rng';
import { balance } from '@hd/data';
import { addDays, exactAgeOn, seasonStartDate } from '../core/date';
import { seasonStartYear } from '../core/season';
import {
  ATTRIBUTE_GROUPS,
  ATTRIBUTE_IDS,
  clampRating,
  type Attributes,
  type AttributeId,
} from './attributes';
import { bodyAt, type Genetics } from './growth';
import { ADULT_HEIGHT_BY_POSITION, POSITION_TEMPLATES, type Position } from './positions';
import type {
  Adolescence,
  Entourage,
  FamilyBackground,
  Origin,
  Player,
  PlayerSetup,
} from './player';

/** Les 5 valeurs résumées affichées au joueur (création, carte joueur). */
export const SUMMARY_GROUPS = {
  shooting: [...ATTRIBUTE_GROUPS.shooting],
  game: [...ATTRIBUTE_GROUPS.offense],
  defense: [...ATTRIBUTE_GROUPS.defense, ...ATTRIBUTE_GROUPS.rebounding],
  physical: [...ATTRIBUTE_GROUPS.physical],
  mental: [...ATTRIBUTE_GROUPS.mental],
} satisfies Record<string, AttributeId[]>;
export type SummaryId = keyof typeof SUMMARY_GROUPS;
export const SUMMARY_IDS = Object.keys(SUMMARY_GROUPS) as SummaryId[];

/** Valeurs résumées d'un joueur : moyenne arrondie de chaque groupe d'attributs. */
export function summaryValues(attributes: Attributes): Record<SummaryId, number> {
  return Object.fromEntries(
    SUMMARY_IDS.map((id) => [
      id,
      Math.round(
        SUMMARY_GROUPS[id].reduce((sum, a) => sum + attributes[a], 0) / SUMMARY_GROUPS[id].length,
      ),
    ]),
  ) as Record<SummaryId, number>;
}

/** Âge au premier jour de la première saison. */
export const STARTING_AGE = 14;

/** Niveau moyen d'un attribut technique chez un freshman prometteur. */
// 34,8 (et non 36) depuis la 2.4 : les parcours d'origine donnent un peu plus de points au départ
// (mesuré : même niveau de début de carrière qu'en 2.3).
const BASE_RATING = 34.8;
/** Bornes des attributs à la création : un gamin de 14 ans n'est jamais déjà pro. */
const START_MIN = 15;
const START_MAX = 70;

/** Recalage par poste pour que chaque poste démarre avec une note générale moyenne comparable. */
const POSITION_BASE_SHIFT: Record<Position, number> = { PG: -1, SG: 1, SF: 4, PF: 1, C: -2 };
/** Écart-type du talent global : ce qui distingue un gamin doué d'un autre, tous attributs confondus. */
const TALENT_SD = 4.5;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

type Effects = Partial<Record<AttributeId, number>>;

/** Applique un même bonus à tous les attributs d'un groupe. */
function groupBonus(bonus: Partial<Record<SummaryId, number>>): Effects {
  const effects: Effects = {};
  for (const [summary, delta] of Object.entries(bonus) as [SummaryId, number][])
    for (const id of SUMMARY_GROUPS[summary]) effects[id] = (effects[id] ?? 0) + delta;
  return effects;
}

/**
 * Parcours d'origine (grille validée le 2026-12-01) : écarts sur les 5 valeurs résumées, d'un total
 * à peu près égal (+8 à +10 ; le fils d'ancien pro compense par sa réputation).
 */
export const ORIGINS: Record<
  Origin,
  { bonus: Partial<Record<SummaryId, number>>; reputation: number }
> = {
  academy: { bonus: { shooting: 5, game: 1, defense: 2, mental: 2 }, reputation: 12 },
  pro_parent: { bonus: { shooting: 3, game: 2, physical: 1, mental: -1 }, reputation: 30 },
  playground: {
    bonus: { shooting: -1, game: 7, defense: -2, physical: 3, mental: 2 },
    reputation: 10,
  },
  other_sport: {
    bonus: { shooting: -4, game: -2, defense: 4, physical: 9, mental: 1 },
    reputation: 3,
  },
  late_bloomer: { bonus: { shooting: 2, game: 4, physical: -4, mental: 6 }, reputation: 2 },
};

/** Milieu familial tiré selon le parcours (poids : modeste, moyen, aisé). */
const BACKGROUND_WEIGHTS: Record<Origin, [number, number, number]> = {
  academy: [1, 3, 3],
  pro_parent: [0, 1, 4],
  playground: [7, 3, 0],
  other_sport: [1, 1, 1],
  late_bloomer: [1, 1, 1],
};

/** Adolescence : la discipline (ou son absence) laisse des traces dès 14 ans. */
const ADOLESCENCE_EFFECTS: Record<Adolescence, Effects> = {
  pro_hygiene: { workEthic: 6, stamina: 2, strength: 1, leadership: -1 },
  balanced: { basketballIQ: 2, composure: 2, workEthic: 1 },
  good_life: { workEthic: -5, composure: 3, leadership: 2, speed: 1 },
};

/** Entourage : celui qui gère tes intérêts façonne aussi ton caractère. */
const ENTOURAGE_EFFECTS: Record<Entourage, Effects> = {
  family: { workEthic: 2, composure: 2 },
  agent: { basketballIQ: 1, leadership: 1 },
  crew: { leadership: 3, composure: 1, workEthic: -1 },
};

const MENTAL_BASE: Partial<Record<AttributeId, { mean: number; sd: number }>> = {
  basketballIQ: { mean: 40, sd: 7 },
  composure: { mean: 45, sd: 10 },
  workEthic: { mean: 50, sd: 12 },
  leadership: { mean: 40, sd: 12 },
};

function drawGenetics(position: Position, origin: Origin, rng: Rng): Genetics {
  const { mean, sd } = ADULT_HEIGHT_BY_POSITION[position];
  // Poussée tardive : quelques centimètres de plus à l'âge adulte, et une maturité qui arrive plus tard.
  const late = origin === 'late_bloomer';
  return {
    adultHeightCm: Math.round(clamp(rng.normal(mean + (late ? 4 : 0), sd), 165, 226) * 10) / 10,
    maturityOffset: Math.round(clamp(rng.normal(late ? 0.9 : 0, 0.8), -1.5, 1.5) * 100) / 100,
    wingspanRatio: Math.round(clamp(rng.normal(1.03, 0.025), 0.97, 1.1) * 1000) / 1000,
    frameBmiOffset: Math.round(clamp(rng.normal(0, 1.1), -2.5, 2.5) * 100) / 100,
  };
}

function drawAttributes(setup: PlayerSetup, genetics: Genetics, rng: Rng): Attributes {
  const template = POSITION_TEMPLATES[setup.position];
  const effects = [
    groupBonus(ORIGINS[setup.origin].bonus),
    ADOLESCENCE_EFFECTS[setup.adolescence],
    ENTOURAGE_EFFECTS[setup.entourage],
  ];

  // Plus grand que la moyenne du poste : meilleur au rebond et au contre, moins vif balle en main.
  const heightZ = (genetics.adultHeightCm - ADULT_HEIGHT_BY_POSITION[setup.position].mean) / 7;
  // Maturation précoce : avantage physique à 14 ans, qui s'estompera avec la croissance des autres.
  const earlyBloom = -genetics.maturityOffset;
  // Longs bras : meilleur en défense et au rebond.
  const reach = (genetics.wingspanRatio - 1.03) * 100;

  const size: Partial<Record<AttributeId, number>> = {
    defReb: 2.5 * heightZ + 0.6 * reach,
    offReb: 2.5 * heightZ + 0.4 * reach,
    block: 2.5 * heightZ + 0.8 * reach,
    interiorD: 2 * heightZ + 0.4 * reach,
    steal: 0.6 * reach,
    speed: -2 * heightZ + 2 * earlyBloom,
    acceleration: -2 * heightZ + 1.5 * earlyBloom,
    ballHandling: -2 * heightZ,
    strength: 4 * earlyBloom,
    vertical: 2.5 * earlyBloom,
    dunk: 3 * earlyBloom + 1.5 * heightZ,
    stamina: 1.5 * earlyBloom,
  };

  const talent = rng.normal(0, TALENT_SD) + POSITION_BASE_SHIFT[setup.position];
  const mental = new Set<AttributeId>(ATTRIBUTE_GROUPS.mental);
  const attributes = {} as Attributes;
  for (const id of ATTRIBUTE_IDS) {
    const base = mental.has(id)
      ? rng.normal(MENTAL_BASE[id]!.mean, MENTAL_BASE[id]!.sd)
      : rng.normal(BASE_RATING + talent, 5);
    const bonus = effects.reduce((sum, table) => sum + (table[id] ?? 0), 0);
    const value = base + (template[id] ?? 0) + bonus + (size[id] ?? 0);
    attributes[id] = clampRating(clamp(value, START_MIN, START_MAX));
  }
  return attributes;
}

export function createPlayer(setup: PlayerSetup, rng: Rng, season: string): Player {
  const start = seasonStartDate(season);
  // Né entre le 2 septembre (N-15) et le 1er septembre (N-14) : 14 ans à la rentrée.
  const birthYear = seasonStartYear(season) - STARTING_AGE;
  const birthDate = addDays(`${birthYear}-09-01`, -rng.int(0, 364));

  const genetics = drawGenetics(setup.position, setup.origin, rng);
  const [modest, middle, wealthy] = BACKGROUND_WEIGHTS[setup.origin];
  const weights: { value: FamilyBackground; weight: number }[] = [
    { value: 'modest', weight: modest },
    { value: 'middle', weight: middle },
    { value: 'wealthy', weight: wealthy },
  ];
  const background = rng.weighted(weights.filter((w) => w.weight > 0));
  const attributes = drawAttributes(setup, genetics, rng);

  return {
    identity: {
      firstName: setup.identity.firstName.trim(),
      lastName: setup.identity.lastName.trim(),
      sex: 'male',
      nationality: setup.nationality,
      birthDate,
      birthPlace: setup.identity.birthPlace,
      homeRegion: setup.identity.birthPlace.region,
      hand: setup.identity.hand,
      background,
      origin: setup.origin,
      adolescence: setup.adolescence,
      entourage: setup.entourage,
      ...(setup.dream ? { dream: setup.dream } : {}),
    },
    position: { primary: setup.position },
    body: bodyAt(genetics, exactAgeOn(birthDate, start)),
    attributes,
    hidden: {
      genetics,
      potential: Math.round(
        clamp(
          rng.normal(balance.progression.potentialMean, balance.progression.potentialSpread) +
            // Venu d'un autre sport : un corps d'athlète, et une marge de progression plus grande.
            (setup.origin === 'other_sport' ? 3 : 0),
          40,
          balance.progression.potentialMax,
        ),
      ),
      injuryProneness: Math.round(clamp(rng.normal(0.3, 0.12), 0.05, 0.9) * 100) / 100,
      clutchGene: Math.round(clamp(rng.normal(0.5, 0.18), 0, 1) * 100) / 100,
    },
  };
}

/**
 * Aperçu d'un parcours d'origine pour un poste : valeurs résumées moyennes à la création (talent
 * moyen, hors morphologie) et réputation de départ. Sert aux cartes de l'étape « Origine ».
 */
export function originPreview(
  position: Position,
  origin: Origin,
): Record<SummaryId, number> & { reputation: number } {
  const template = POSITION_TEMPLATES[position];
  const bonus = groupBonus(ORIGINS[origin].bonus);
  const mental = new Set<AttributeId>(ATTRIBUTE_GROUPS.mental);
  const attributes = {} as Attributes;
  for (const id of ATTRIBUTE_IDS) {
    const base = mental.has(id)
      ? MENTAL_BASE[id]!.mean
      : BASE_RATING + POSITION_BASE_SHIFT[position];
    attributes[id] = clamp(base + (template[id] ?? 0) + (bonus[id] ?? 0), START_MIN, START_MAX);
  }
  return { ...summaryValues(attributes), reputation: ORIGINS[origin].reputation };
}
