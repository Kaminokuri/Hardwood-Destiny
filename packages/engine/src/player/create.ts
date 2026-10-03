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
import type { Entourage, FamilyBackground, Lifestyle, Player, PlayerSetup } from './player';

/** Âge au premier jour de la première saison. */
export const STARTING_AGE = 14;

/** Niveau moyen d'un attribut technique chez un freshman prometteur. */
const BASE_RATING = 36;
/** Bornes des attributs à la création : un gamin de 14 ans n'est jamais déjà pro. */
const START_MIN = 15;
const START_MAX = 70;

/** Recalage par poste pour que chaque poste démarre avec une note générale moyenne comparable. */
const POSITION_BASE_SHIFT: Record<Position, number> = { PG: -1, SG: 1, SF: 4, PF: 1, C: -2 };
/** Écart-type du talent global : ce qui distingue un gamin doué d'un autre, tous attributs confondus. */
const TALENT_SD = 4.5;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/** Effets du milieu familial : accès aux entraîneurs contre caractère forgé par l'adversité. */
const BACKGROUND_EFFECTS: Record<FamilyBackground, Partial<Record<AttributeId, number>>> = {
  modest: { workEthic: 6, composure: 3, leadership: 2 },
  middle: { basketballIQ: 2, workEthic: 2 },
  wealthy: {
    closeShot: 3,
    midRange: 3,
    threePoint: 3,
    freeThrow: 3,
    ballHandling: 3,
    passing: 2,
    workEthic: -3,
  },
};

/** Effets du style de vie : la personnalité façonne le joueur dès 14 ans. */
const LIFESTYLE_EFFECTS: Record<Lifestyle, Partial<Record<AttributeId, number>>> = {
  gym_rat: { workEthic: 8, stamina: 3, strength: 2, freeThrow: 2, leadership: -2 },
  streetballer: {
    ballHandling: 5,
    finishing: 3,
    dunk: 2,
    composure: 3,
    basketballIQ: -3,
    perimeterD: -2,
  },
  student: { basketballIQ: 6, composure: 2, freeThrow: 2, passing: 1 },
  showman: { dunk: 4, ballHandling: 2, passing: 2, leadership: 2, composure: 2, workEthic: -3 },
  carefree: { speed: 2, vertical: 2, composure: 4, workEthic: -7, basketballIQ: -1 },
};

/** Effets de l'entourage : le soutien (ou son absence) laisse des traces. */
const ENTOURAGE_EFFECTS: Record<Entourage, Partial<Record<AttributeId, number>>> = {
  involved_parents: { workEthic: 3, composure: 3, basketballIQ: 1 },
  single_mother: { workEthic: 5, leadership: 3, composure: 2 },
  former_player_brother: { basketballIQ: 5, closeShot: 2, midRange: 2, perimeterD: 2 },
  aau_mentor: { basketballIQ: 2, ballHandling: 2, threePoint: 2, leadership: 1 },
  distant_family: { leadership: 4, composure: -2, workEthic: 1 },
};

const MENTAL_BASE: Partial<Record<AttributeId, { mean: number; sd: number }>> = {
  basketballIQ: { mean: 40, sd: 7 },
  composure: { mean: 45, sd: 10 },
  workEthic: { mean: 50, sd: 12 },
  leadership: { mean: 40, sd: 12 },
};

function drawGenetics(position: Position, rng: Rng): Genetics {
  const { mean, sd } = ADULT_HEIGHT_BY_POSITION[position];
  return {
    adultHeightCm: Math.round(clamp(rng.normal(mean, sd), 165, 226) * 10) / 10,
    maturityOffset: Math.round(clamp(rng.normal(0, 0.8), -1.5, 1.5) * 100) / 100,
    wingspanRatio: Math.round(clamp(rng.normal(1.03, 0.025), 0.97, 1.1) * 1000) / 1000,
    frameBmiOffset: Math.round(clamp(rng.normal(0, 1.1), -2.5, 2.5) * 100) / 100,
  };
}

function drawAttributes(setup: PlayerSetup, genetics: Genetics, rng: Rng): Attributes {
  const template = POSITION_TEMPLATES[setup.position];
  const effects = [
    BACKGROUND_EFFECTS[setup.background],
    LIFESTYLE_EFFECTS[setup.lifestyle],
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

  const genetics = drawGenetics(setup.position, rng);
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
      background: setup.background,
      lifestyle: setup.lifestyle,
      entourage: setup.entourage,
    },
    position: { primary: setup.position },
    body: bodyAt(genetics, exactAgeOn(birthDate, start)),
    attributes,
    hidden: {
      genetics,
      potential: Math.round(
        clamp(
          rng.normal(balance.progression.potentialMean, balance.progression.potentialSpread),
          40,
          balance.progression.potentialMax,
        ),
      ),
      injuryProneness: Math.round(clamp(rng.normal(0.3, 0.12), 0.05, 0.9) * 100) / 100,
      clutchGene: Math.round(clamp(rng.normal(0.5, 0.18), 0, 1) * 100) / 100,
    },
  };
}
