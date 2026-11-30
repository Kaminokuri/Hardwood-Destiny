import type { GameState } from '@hd/engine';
import { useNationText } from './nationText';

/** Nom de la sélection du joueur : « Équipe de France », « Team USA ». */
export function useNationalTeam(state: GameState): string {
  const nation = state.player.identity.nationality;
  const text = useNationText(nation);
  return text('international.team');
}
