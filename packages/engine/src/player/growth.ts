import { z } from 'zod';

/**
 * Pourcentage de la taille adulte atteint selon l'âge, pour un garçon à maturation « normale ».
 * Dérivé des médianes des courbes de croissance CDC (2000) : 163,8 cm à 14 ans pour ~177 cm adulte.
 */
const HEIGHT_PCT_BY_AGE: ReadonlyArray<readonly [age: number, pct: number]> = [
  [10, 0.781],
  [11, 0.81],
  [12, 0.843],
  [13, 0.883],
  [14, 0.926],
  [15, 0.962],
  [16, 0.98],
  [17, 0.99],
  [18, 0.995],
  [19, 0.998],
  [20, 0.9995],
  [21, 1],
];

/**
 * IMC de référence d'un jeune basketteur selon l'âge (sec et athlétique).
 * Adulte : ~24, proche de la moyenne NBA.
 */
const BMI_BY_AGE: ReadonlyArray<readonly [age: number, bmi: number]> = [
  [10, 17],
  [14, 19.3],
  [16, 20.6],
  [18, 21.8],
  [21, 23],
  [25, 24],
];

/** Données génétiques cachées, fixées à la création. */
export const GeneticsSchema = z.object({
  /** Taille adulte visée (cm). */
  adultHeightCm: z.number().min(150).max(240),
  /** Avance (<0) ou retard (>0) de maturation, en années. */
  maturityOffset: z.number().min(-2).max(2),
  /** Envergure / taille. */
  wingspanRatio: z.number().min(0.95).max(1.12),
  /** Écart d'IMC propre à la morphologie (ossature). */
  frameBmiOffset: z.number().min(-3).max(3),
});
export type Genetics = z.infer<typeof GeneticsSchema>;

export const BodySchema = z.object({
  heightCm: z.number(),
  wingspanCm: z.number(),
  standingReachCm: z.number(),
  weightKg: z.number(),
});
export type Body = z.infer<typeof BodySchema>;

function interpolate(table: ReadonlyArray<readonly [number, number]>, x: number): number {
  const first = table[0]!;
  const last = table[table.length - 1]!;
  if (x <= first[0]) return first[1];
  if (x >= last[0]) return last[1];
  for (let i = 1; i < table.length; i++) {
    const [x1, y1] = table[i]!;
    const [x0, y0] = table[i - 1]!;
    if (x <= x1) return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
  }
  return last[1];
}

export function heightPctAt(age: number, maturityOffset: number): number {
  return interpolate(HEIGHT_PCT_BY_AGE, age - maturityOffset);
}

const round1 = (n: number) => Math.round(n * 10) / 10;

/**
 * Morphologie à un âge donné, entièrement déterminée par la génétique.
 * Les bonus d'entraînement (masse musculaire) s'ajouteront plus tard via `extraWeightKg`.
 */
export function bodyAt(genetics: Genetics, age: number, extraWeightKg = 0): Body {
  const heightCm = genetics.adultHeightCm * heightPctAt(age, genetics.maturityOffset);
  const wingspanCm = heightCm * genetics.wingspanRatio;
  // Hauteur de main debout : ~1,33 × la taille, modulée par l'envergure.
  const standingReachCm = heightCm * 0.875 + wingspanCm * 0.445;
  const bmi = interpolate(BMI_BY_AGE, age) + genetics.frameBmiOffset;
  const heightM = heightCm / 100;
  return {
    heightCm: round1(heightCm),
    wingspanCm: round1(wingspanCm),
    standingReachCm: round1(standingReachCm),
    weightKg: round1(bmi * heightM * heightM + extraWeightKg),
  };
}
