import { getNationData, type College } from '@hd/data';
import { z } from 'zod';
import type { Rng } from '../../core/rng';
import type { GameState } from '../../core/state';
import { ProgramProfileSchema } from '../../player/school';

/** Lycées et universités : ceux des États-Unis, quelle que soit la nationalité du joueur. */
const US_DATA = 'US';

/** Niveaux universitaires : les trois niveaux de Division I, la Division II et les facs communautaires. */
export const CollegeTierSchema = z.enum(['power', 'mid_major', 'low_major', 'd2', 'juco']);
export type CollegeTier = z.infer<typeof CollegeTierSchema>;

/** Université du joueur : un vrai programme de Division I, ou une fac générique (D2, JUCO). */
export const CollegeStateSchema = z.object({
  /** « ncaa.duke » pour un vrai programme, « generic.d2 » / « generic.juco » sinon. */
  teamId: z.string(),
  tier: CollegeTierSchema,
  conferenceId: z.string().optional(),
  region: z.string(),
  profile: ProgramProfileSchema,
});
export type CollegeState = z.infer<typeof CollegeStateSchema>;

/** Parcours universitaire. */
export const NcaaStateSchema = z.object({
  /** Saisons jouées (4 au maximum en NCAA). */
  seasonsPlayed: z.number().int().min(0),
  /** Années passées à l'université (5 au maximum). */
  yearsEnrolled: z.number().int().min(0),
  /** Le redshirt (une année sans jouer, sans perdre d'éligibilité) a déjà été utilisé. */
  redshirtUsed: z.boolean(),
  /** Années passées en fac communautaire. */
  jucoYears: z.number().int().min(0),
  /** S'est présenté à la draft NBA. */
  declared: z.boolean(),
});
export type NcaaState = z.infer<typeof NcaaStateSchema>;

export const INITIAL_NCAA: NcaaState = {
  seasonsPlayed: 0,
  yearsEnrolled: 0,
  redshirtUsed: false,
  jucoYears: 0,
  declared: false,
};

/** Prestige visé selon les étoiles : un 5 étoiles attire les meilleurs programmes. */
const TARGET_PRESTIGE = [48, 54, 62, 72, 84, 93];

/** Profils des facs génériques. */
const GENERIC: Record<'d2' | 'juco', CollegeState['profile']> = {
  d2: { coaching: 42, exposure: 30, level: 38, depth: 40 },
  juco: { coaching: 44, exposure: 36, level: 42, depth: 44 },
};

export function fromCollege(college: College): CollegeState {
  return {
    teamId: college.id,
    tier: college.tier,
    conferenceId: college.conferenceId,
    region: college.region,
    profile: { ...college.profile },
  };
}

export function genericCollege(tier: 'd2' | 'juco', region: string): CollegeState {
  return { teamId: `generic.${tier}`, tier, region, profile: { ...GENERIC[tier] } };
}

/**
 * Choisit l'université réelle derrière une offre : un programme du niveau demandé, dont le prestige
 * correspond aux étoiles du joueur, de préférence dans sa grande région.
 */
export function pickCollege(
  state: GameState,
  rng: Rng,
  tier: 'power' | 'mid_major' | 'low_major',
  exclude: readonly string[] = [],
): College | undefined {
  const { colleges, places } = getNationData(US_DATA);
  const bigRegion = (code: string) => places.regions.find((r) => r.code === code)?.region;
  const home = bigRegion(state.player.identity.homeRegion);
  const target = TARGET_PRESTIGE[state.recruiting.stars] ?? 60;
  const pool = colleges.filter((c) => c.tier === tier && !exclude.includes(c.id));
  if (pool.length === 0) return undefined;
  return rng.weighted(
    pool.map((c) => ({
      value: c,
      weight:
        Math.exp(-Math.abs(c.prestige - target) / 8) * (bigRegion(c.region) === home ? 1.8 : 1),
    })),
  );
}

export function collegeFor(
  state: GameState,
  rng: Rng,
  tier: CollegeTier,
  teamId?: string,
): CollegeState {
  if (tier === 'd2' || tier === 'juco')
    return genericCollege(tier, state.player.identity.homeRegion);
  const { colleges } = getNationData(US_DATA);
  const chosen = colleges.find((c) => c.id === teamId) ?? pickCollege(state, rng, tier);
  return chosen ? fromCollege(chosen) : genericCollege('d2', state.player.identity.homeRegion);
}

/** Niveau universitaire accessible selon les étoiles (sortie de JUCO, réorientation). */
export function tierForStars(stars: number): CollegeTier {
  if (stars >= 4) return 'power';
  if (stars >= 3) return 'mid_major';
  if (stars >= 2) return 'low_major';
  return 'd2';
}

export const TransferChoiceSchema = z.object({
  id: z.enum(['a', 'b', 'c', 'd']),
  /** Université d'accueil ; absente pour « rester ». */
  college: CollegeStateSchema.optional(),
});
export type TransferChoice = z.infer<typeof TransferChoiceSchema>;

const TIER_ORDER: CollegeTier[] = ['power', 'mid_major', 'low_major'];

/**
 * Transfer portal : rester, viser plus haut (si les performances le permettent), changer de
 * programme au même niveau, ou descendre d'un niveau pour un rôle garanti.
 */
export function transferChoices(state: GameState, rng: Rng, ppg: number): TransferChoice[] {
  const current = state.college;
  const { colleges } = getNationData(US_DATA);
  const choices: TransferChoice[] = [{ id: 'a' }];
  if (!current || current.teamId.startsWith('generic.')) return choices;
  const currentPrestige = colleges.find((c) => c.id === current.teamId)?.prestige ?? 50;
  const tierIndex = TIER_ORDER.indexOf(current.tier);
  const taken = new Set([current.teamId]);
  const pick = (tier: CollegeTier | undefined, target: number): CollegeState | undefined => {
    const pool = colleges.filter((c) => c.tier === tier && !taken.has(c.id));
    if (pool.length === 0) return undefined;
    const chosen = rng.weighted(
      pool.map((c) => ({ value: c, weight: Math.exp(-Math.abs(c.prestige - target) / 6) })),
    );
    taken.add(chosen.id);
    return fromCollege(chosen);
  };
  const ids = ['b', 'c', 'd'] as const;
  const candidates: (CollegeState | undefined)[] = [];
  // Plus haut : réservé à un joueur qui a produit.
  if (ppg >= 12) {
    const upTier = tierIndex > 0 && ppg >= 15 ? TIER_ORDER[tierIndex - 1] : current.tier;
    candidates.push(pick(upTier, Math.min(97, currentPrestige + 12)));
  }
  candidates.push(pick(current.tier, currentPrestige));
  if (tierIndex < TIER_ORDER.length - 1) {
    candidates.push(pick(TIER_ORDER[tierIndex + 1], currentPrestige - 10));
  }
  candidates
    .filter((c): c is CollegeState => c !== undefined)
    .slice(0, 3)
    .forEach((college, i) => choices.push({ id: ids[i]!, college }));
  return choices;
}
