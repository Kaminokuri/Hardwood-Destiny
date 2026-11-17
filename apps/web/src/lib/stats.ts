import type { StatLine } from '@hd/engine';

const fr = new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

/** Moyenne par match, à la française : « 12,4 ». */
export function perGame(line: StatLine, key: keyof StatLine): string {
  return line.games > 0 ? fr.format(line[key] / line.games) : '–';
}

/** Pourcentage de réussite : « 45,2 ». */
export function pct(made: number, attempts: number): string {
  return attempts > 0 ? fr.format((made / attempts) * 100) : '–';
}
