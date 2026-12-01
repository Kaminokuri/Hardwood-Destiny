import { z } from 'zod';
import { balance } from '@hd/data';
import type { Rng } from '../core/rng';
import type { GameState } from '../core/state';
import { NO_PASS_NO_PLAY_GPA, QUALIFIER_GPA } from './academics';
import { pickCollege } from '../career/us/college';

/** Niveaux d'université (les vraies universités arrivent avec la NCAA, en 0.8). */
export const TIERS = ['power', 'mid_major', 'low_major', 'd2', 'juco'] as const;
export const TierSchema = z.enum(TIERS);
export type Tier = z.infer<typeof TierSchema>;
const D1: readonly Tier[] = ['power', 'mid_major', 'low_major'];

export const RecruitingSchema = z.object({
  stars: z.number().int().min(0).max(5),
  /** Note de prospect (projection du joueur vue par les recruteurs). */
  score: z.number(),
  /** Offres reçues ; une offre de Division I vient d'une vraie université (teamId). */
  offers: z.array(
    z.object({ tier: TierSchema, turn: z.number().int(), teamId: z.string().optional() }),
  ),
  committed: z.union([TierSchema, z.enum(['prep_year', 'no_college'])]).optional(),
  /** Université précise de l'engagement. */
  committedTeam: z.string().optional(),
});
export type Recruiting = z.infer<typeof RecruitingSchema>;

export const CommitChoiceSchema = z.object({
  id: z.enum(['a', 'b', 'c', 'd']),
  target: z.union([TierSchema, z.enum(['prep_year', 'no_college'])]),
  teamId: z.string().optional(),
});
export type CommitChoice = z.infer<typeof CommitChoiceSchema>;

export const INITIAL_RECRUITING: Recruiting = { stars: 0, score: 0, offers: [] };

/** Seuils de note de prospect pour 1 à 5 étoiles (calés par simulation : ~3 % de 5 étoiles en senior). */
const STAR_THRESHOLDS = balance.recruiting.starThresholds;

export function starsFor(score: number): number {
  return STAR_THRESHOLDS.filter((t) => score >= t).length;
}

/** Probabilité par tour de recevoir une offre de chaque niveau, selon les étoiles. */
const OFFER_RATES: Record<number, Partial<Record<Tier, number>>> = {
  5: { power: 0.5, mid_major: 0.15 },
  4: { power: 0.3, mid_major: 0.3, low_major: 0.1 },
  3: { power: 0.04, mid_major: 0.25, low_major: 0.25, d2: 0.05 },
  2: { mid_major: 0.03, low_major: 0.15, d2: 0.15, juco: 0.1 },
  1: { low_major: 0.03, d2: 0.1, juco: 0.15 },
  0: { d2: 0.02, juco: 0.08 },
};
const MAX_PER_TIER = 3;

/**
 * Projection du joueur par les recruteurs : note actuelle + marge de progression jusqu'à 18 ans,
 * réputation, exposition du lycée et production statistique.
 */
export function prospectScore(state: GameState, overall: number, age: number, ppg: number): number {
  const projection = Math.max(0, 18 - age) * 3;
  const reputation = state.status.reputation / 8;
  const exposure = state.school ? (state.school.profile.exposure - 50) / 8 : 0;
  const production = Math.max(0, Math.min(5, (ppg - 8) / 3));
  return Math.round((overall + projection + reputation + exposure + production) * 10) / 10;
}

/** Met à jour étoiles et offres (appelé à chaque tour de la période de recrutement). */
export function updateRecruiting(
  state: GameState,
  rng: Rng,
  score: number,
): { newOffers: Tier[]; starsBefore: number } {
  const rec = state.recruiting;
  const starsBefore = rec.stars;
  rec.score = score;
  rec.stars = starsFor(score);
  if (rec.committed) return { newOffers: [], starsBefore };

  const exposure = state.school ? state.school.profile.exposure : 45;
  const gpa = state.academics.gpa;
  const newOffers: Tier[] = [];
  for (const [tier, rate] of Object.entries(OFFER_RATES[rec.stars] ?? {}) as [Tier, number][]) {
    if (rec.offers.filter((o) => o.tier === tier).length >= MAX_PER_TIER) continue;
    let p = rate * (0.5 + exposure / 100);
    // Un dossier scolaire fragile fait fuir les universités de Division I.
    if (gpa < NO_PASS_NO_PLAY_GPA && D1.includes(tier)) p = 0;
    else if (gpa < QUALIFIER_GPA && (tier === 'power' || tier === 'mid_major')) p /= 2;
    if (state.flags.includes('cheating_scandal') && tier === 'power') p = 0;
    if (rng.chance(p)) {
      // Les offres de Division I viennent de vraies universités (une seule offre par université).
      const college =
        tier === 'power' || tier === 'mid_major' || tier === 'low_major'
          ? pickCollege(
              state,
              rng,
              tier,
              rec.offers.flatMap((o) => (o.teamId ? [o.teamId] : [])),
            )
          : undefined;
      rec.offers.push({
        tier,
        turn: state.clock.turnNumber,
        ...(college ? { teamId: college.id } : {}),
      });
      newOffers.push(tier);
    }
  }
  return { newOffers, starsBefore };
}

/** Options d'engagement : les meilleures offres par niveau, complétées par les voies de repli. */
export function commitChoices(state: GameState): CommitChoice[] {
  // Les trois meilleures offres (par niveau, puis par ordre d'arrivée), puis les voies de repli.
  // Une offre D2 ou JUCO n'a pas d'université précise : une seule option par niveau.
  const seen = new Set<string>();
  const best = [...state.recruiting.offers]
    .sort((a, b) => TIERS.indexOf(a.tier) - TIERS.indexOf(b.tier) || a.turn - b.turn)
    .filter((o) => {
      const key = o.teamId ?? o.tier;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, 3);
  const choices: Omit<CommitChoice, 'id'>[] = best.map((o) => ({
    target: o.tier,
    ...(o.teamId ? { teamId: o.teamId } : {}),
  }));
  choices.push({ target: 'prep_year' });
  if (choices.length < 4) choices.push({ target: 'no_college' });
  const ids = ['a', 'b', 'c', 'd'] as const;
  return choices.slice(0, 4).map((c, i) => ({ id: ids[i]!, ...c }));
}
