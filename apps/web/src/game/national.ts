import type { GameState } from '@hd/engine';
import { useNationText } from './nationText';

/** Drapeau d'un pays à partir de son code (« FR » → 🇫🇷). */
export function flagOf(code: string): string {
  return [...code.toUpperCase()]
    .map((c) => String.fromCodePoint(0x1f1e6 + c.charCodeAt(0) - 65))
    .join('');
}

/** Nom de la sélection du joueur, avec son drapeau : « 🇫🇷 Équipe de France », « 🇺🇸 Team USA ». */
export function useNationalTeam(state: GameState): string {
  const nation = state.player.identity.nationality;
  const text = useNationText(nation);
  return `${flagOf(nation)} ${text('international.team')}`;
}
