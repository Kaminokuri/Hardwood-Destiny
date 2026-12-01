import { getNationData, type HighSchool } from '@hd/data';
import { z } from 'zod';
import type { Rng } from '../core/rng';
import type { GameState } from '../core/state';
import { luckySurprise } from '../career/surprise';
import { TUITION_CAPACITY } from './finances';

/** Lycées et universités : ceux des États-Unis, quelle que soit la nationalité du joueur. */
const US_DATA = 'US';

export const ProgramProfileSchema = z.object({
  coaching: z.number(),
  exposure: z.number(),
  level: z.number(),
  depth: z.number(),
});

/** Lycée du joueur : un programme réel (données) ou un lycée local généré. */
export const SchoolSchema = z.object({
  id: z.string(),
  kind: z.enum(['real', 'local']),
  type: z.enum(['national_prep', 'private', 'public']),
  region: z.string(),
  cityId: z.string().optional(),
  profile: ProgramProfileSchema,
  tuition: z.number().int().min(0),
});
export type School = z.infer<typeof SchoolSchema>;

/** Une option de lycée proposée au joueur, éventuellement verrouillée. */
export const SchoolChoiceSchema = z.object({
  id: z.enum(['a', 'b', 'c', 'd']),
  school: SchoolSchema,
  /** Raison du verrou : niveau insuffisant, ou frais trop élevés pour la famille. */
  locked: z.enum(['level', 'tuition']).optional(),
  /** Le programme offre une bourse (frais pris en charge). */
  scholarship: z.boolean().optional(),
  /** Offre surprise : un grand programme qui veut le joueur malgré son niveau. */
  surprise: z.boolean().optional(),
});
export type SchoolChoice = z.infer<typeof SchoolChoiceSchema>;

const round = (v: number) => Math.round(Math.min(99, Math.max(20, v)));

function fromData(s: HighSchool): School {
  return {
    id: s.id,
    kind: 'real',
    type: s.type,
    region: s.region,
    ...(s.cityId ? { cityId: s.cityId } : {}),
    profile: { ...s.profile },
    tuition: s.tuition,
  };
}

/** Lycée public du quartier : modeste, mais du temps de jeu garanti. */
function localPublic(cityId: string, region: string, rng: Rng): School {
  return {
    id: `local.${cityId}.public`,
    kind: 'local',
    type: 'public',
    region,
    cityId,
    profile: {
      coaching: round(rng.normal(46, 5)),
      exposure: round(rng.normal(38, 5)),
      level: round(rng.normal(46, 4)),
      depth: round(rng.normal(42, 4)),
    },
    tuition: 0,
  };
}

/** Lycée catholique de la ville : mieux encadré, plus exposé, payant. */
function localCatholic(cityId: string, region: string, rng: Rng): School {
  return {
    id: `local.${cityId}.catholic`,
    kind: 'local',
    type: 'private',
    region,
    cityId,
    profile: {
      coaching: round(rng.normal(56, 4)),
      exposure: round(rng.normal(52, 4)),
      level: round(rng.normal(56, 3)),
      depth: round(rng.normal(55, 3)),
    },
    tuition: 12000,
  };
}

/** Note minimale pour qu'un programme réel recrute le joueur, selon son niveau. */
export function requiredOverall(school: School): number {
  if (school.type === 'national_prep') return 46;
  return school.profile.level >= 75 ? 42 : 38;
}

/**
 * Lycées proposés au joueur : le public du quartier, le catholique de la ville, le meilleur
 * programme de la région et une prep school nationale (ces deux derniers peuvent être verrouillés).
 */
export function schoolChoices(state: GameState, rng: Rng, overall: number): SchoolChoice[] {
  const { identity } = state.player;
  const { highSchools, places } = getNationData(US_DATA);
  const home = identity.birthPlace;
  const bigRegion = places.regions.find((r) => r.code === home.region)?.region;
  const sameBigRegion = (s: HighSchool) =>
    places.regions.find((r) => r.code === s.region)?.region === bigRegion;

  const nonPrep = highSchools.filter((s) => s.type !== 'national_prep');
  const powerhouse =
    [...nonPrep.filter((s) => s.region === home.region)].sort(
      (a, b) => b.profile.level - a.profile.level,
    )[0] ??
    rng.pick(nonPrep.filter(sameBigRegion).length > 0 ? nonPrep.filter(sameBigRegion) : nonPrep);
  const preps = highSchools.filter((s) => s.type === 'national_prep');
  const nearPreps = preps.filter(sameBigRegion);
  const prep = rng.pick(nearPreps.length > 0 ? nearPreps : preps);

  // Les lycées locaux accueillent tout le monde ; seuls les grands programmes sélectionnent.
  const lock = (school: School): SchoolChoice['locked'] =>
    school.kind === 'real' && overall < requiredOverall(school) ? 'level' : undefined;
  const choices: SchoolChoice[] = [
    { id: 'a', school: localPublic(home.cityId, home.region, rng) },
    { id: 'b', school: localCatholic(home.cityId, home.region, rng) },
    { id: 'c', school: fromData(powerhouse) },
    { id: 'd', school: fromData(prep) },
  ];
  // Bourse : un programme qui veut vraiment le joueur prend en charge ses frais.
  const scholarship = (school: School) =>
    school.tuition > 0 &&
    (school.kind === 'real' ? overall >= requiredOverall(school) + 3 : overall >= 44);
  const capacity = TUITION_CAPACITY[identity.background];
  const surprise = luckySurprise(state);
  return choices.map((c) => {
    // Offre surprise : la prep school nationale veut le joueur, bourse comprise.
    if (surprise && c.id === 'd' && lock(c.school) === 'level') {
      return { ...c, scholarship: true, surprise: true };
    }
    const granted = scholarship(c.school);
    const locked =
      lock(c.school) ?? (!granted && c.school.tuition > capacity ? 'tuition' : undefined);
    return { ...c, ...(granted ? { scholarship: true } : {}), ...(locked ? { locked } : {}) };
  });
}

/** Transfert : un programme réel de la catégorie demandée (hors lycée actuel). */
export function transferTarget(
  state: GameState,
  rng: Rng,
  kind: 'national_prep' | 'powerhouse',
): School | undefined {
  const { highSchools } = getNationData(US_DATA);
  const current = state.school?.id;
  const pool = highSchools.filter(
    (s) =>
      s.id !== current &&
      (kind === 'national_prep'
        ? s.type === 'national_prep'
        : s.type !== 'national_prep' && s.profile.level >= 70),
  );
  return pool.length > 0 ? fromData(rng.pick(pool)) : undefined;
}
