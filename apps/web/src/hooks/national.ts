import type { GameState } from '@hd/engine';
import { useNationText } from './nationText';
import { flagEmoji } from '../lib/flags';

/** Nom de la sélection du joueur, avec son drapeau : « 🇫🇷 Équipe de France », « 🇺🇸 Team USA ». */
export function useNationalTeam(state: GameState): string {
  const nation = state.player.identity.nationality;
  const text = useNationText(nation);
  return `${flagEmoji(nation)} ${text('international.team')}`;
}
