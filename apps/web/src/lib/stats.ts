import type { StatLine } from '@hd/engine';

import { formatDecimal } from './locale';

/** Moyenne par match, dans la langue du jeu : « 12,4 » ou « 12.4 ». */
export function perGame(line: StatLine, key: keyof StatLine): string {
  return line.games > 0 ? formatDecimal(line[key] / line.games, 1) : '–';
}

/** Pourcentage de réussite : « 45,2 » ou « 45.2 ». */
export function pct(made: number, attempts: number): string {
  return attempts > 0 ? formatDecimal((made / attempts) * 100, 1) : '–';
}
