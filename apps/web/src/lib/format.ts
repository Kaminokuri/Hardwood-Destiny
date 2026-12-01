import { formatDecimal } from './locale';

/** Taille façon vidéo de référence : 178 → « 1M78 ». */
export function formatHeightShort(cm: number): string {
  const rounded = Math.round(cm);
  return `${Math.floor(rounded / 100)}M${String(rounded % 100).padStart(2, '0')}`;
}

/** Taille en mètres, dans la langue du jeu : 178 → « 1,78 m » ou « 1.78 m ». */
export function formatHeight(cm: number): string {
  return `${formatDecimal(Math.round(cm) / 100, 2)} m`;
}

/** Taille en pieds et pouces, l'unité du basket américain : 178 → « 5'10" ». */
export function formatHeightImperial(cm: number): string {
  const totalInches = Math.round(cm / 2.54);
  return `${Math.floor(totalInches / 12)}'${totalInches % 12}"`;
}

export function formatWeight(kg: number): string {
  return `${Math.round(kg)} kg`;
}

export function formatWeightImperial(kg: number): string {
  return `${Math.round(kg * 2.20462)} lbs`;
}
