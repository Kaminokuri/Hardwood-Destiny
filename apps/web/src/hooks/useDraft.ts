import { draftProjection, draftScore, exactAgeOn, type GameState } from '@hd/engine';

/** Projection à la draft NBA du joueur, à la date du tour. */
export function useDraftProjection(state: GameState) {
  const date = state.clock.date ?? `${state.clock.season.slice(0, 4)}-09-01`;
  return draftProjection(draftScore(state, exactAgeOn(state.player.identity.birthDate, date)));
}
