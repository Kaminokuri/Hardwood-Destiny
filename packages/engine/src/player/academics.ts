import { z } from 'zod';
import type { Rng } from '../core/rng';
import type { GameState } from '../core/state';
import type { Player } from './player';

export const FocusSchema = z.enum(['basketball', 'balanced', 'academics']);
export type Focus = z.infer<typeof FocusSchema>;

export const EligibilitySchema = z.enum(['qualifier', 'redshirt', 'nonqualifier']);
export type Eligibility = z.infer<typeof EligibilitySchema>;

export const AcademicsSchema = z.object({
  /** Moyenne scolaire actuelle (sur 4). */
  gpa: z.number().min(0).max(4),
  focus: FocusSchema,
  /** Moyenne de chaque année terminée (sert au calcul d'éligibilité NCAA). */
  yearGpas: z.array(z.number()),
  eligibility: EligibilitySchema.optional(),
});
export type Academics = z.infer<typeof AcademicsSchema>;

/** Seuils NCAA Division I (moyenne des « core courses »). */
export const QUALIFIER_GPA = 2.3;
export const REDSHIRT_GPA = 2.0;
/** Sous ce seuil, règle « no pass, no play » : le joueur ne peut pas jouer. */
export const NO_PASS_NO_PLAY_GPA = 2.0;

/** Effet de la priorité sur la progression basket. */
export const FOCUS_PROGRESS: Record<Focus, number> = {
  basketball: 1.15,
  balanced: 1,
  academics: 0.85,
};
const FOCUS_DRIFT: Record<Focus, number> = { basketball: -0.05, balanced: 0, academics: 0.06 };

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
const round2 = (v: number) => Math.round(v * 100) / 100;

export function initialAcademics(player: Player, rng: Rng): Academics {
  const { lifestyle, background } = player.identity;
  const bias =
    (lifestyle === 'student' ? 0.4 : lifestyle === 'carefree' ? -0.3 : 0) +
    (background === 'wealthy' ? 0.15 : background === 'modest' ? -0.05 : 0);
  return {
    gpa: round2(clamp(rng.normal(2.9, 0.35) + bias, 1.6, 4)),
    focus: 'balanced',
    yearGpas: [],
  };
}

/** Évolution de la moyenne pendant un tour, selon la priorité, le caractère et les profs. */
export function gpaDrift(state: GameState, rng: Rng): number {
  const { lifestyle, entourage } = state.player.identity;
  const personality =
    (lifestyle === 'student'
      ? 0.02
      : lifestyle === 'carefree'
        ? -0.02
        : lifestyle === 'showman'
          ? -0.01
          : 0) +
    (entourage === 'involved_parents' ? 0.01 : entourage === 'distant_family' ? -0.01 : 0);
  const teachers = state.relations.teachers * 0.0005;
  return FOCUS_DRIFT[state.academics.focus] + personality + teachers + rng.normal(0, 0.03);
}

export function applyGpa(academics: Academics, delta: number): number {
  const before = academics.gpa;
  academics.gpa = round2(clamp(before + delta, 0, 4));
  return academics.gpa - before;
}

export function eligibilityOf(coreGpa: number): Eligibility {
  if (coreGpa >= QUALIFIER_GPA) return 'qualifier';
  if (coreGpa >= REDSHIRT_GPA) return 'redshirt';
  return 'nonqualifier';
}

export function coreGpa(academics: Academics): number {
  const years = academics.yearGpas.length > 0 ? academics.yearGpas : [academics.gpa];
  return round2(years.reduce((a, b) => a + b, 0) / years.length);
}

/**
 * Le joueur est-il scolarisé en France (collège, lycée, pôle, centre de formation) ? Sa moyenne
 * s'affiche alors sur 20 ; aux États-Unis (prep school, université), en GPA.
 */
export function usesFrenchGrades(state: GameState): boolean {
  return state.phase === 'fr_youth' || state.phase === 'euro_pro';
}

/** Moyenne sur 20 équivalente à un GPA (4,0 → 20 ; 2,0 → 11 ; 0 → 2). */
export function frenchGrade(gpa: number): number {
  return Math.round(clamp(2 + gpa * 4.5, 0, 20) * 10) / 10;
}
