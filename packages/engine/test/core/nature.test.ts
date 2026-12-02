import { describe, expect, it } from 'vitest';
import {
  ContentPackSchema,
  acknowledgeOutcome,
  choose,
  getTurnView,
  newGame,
  prepareTurn,
  type GameState,
} from '../../src';
import { spiritWord, stanceOf } from '../../src/player/personality';
import { gameOptions } from '../fixtures';

const content = ContentPackSchema.parse({
  calendar: {
    phase: 'high_school',
    years: ['freshman'],
    season: [{ stage: 'preseason', turns: 6, from: '11-01', to: '11-30' }],
  },
  events: [
    {
      id: 't.first',
      phase: 'high_school',
      weight: 100000,
      once: true,
      scene: { location: 'school' },
      options: [
        { id: 'a', effects: [{ setFlag: 'started' }] },
        { id: 'b', effects: [{ setFlag: 'started' }] },
      ],
    },
    {
      id: 'nature.choice',
      phase: 'high_school',
      when: { minTurn: 1, notFlags: ['nature_chosen'] },
      weight: 100000,
      once: true,
      dynamic: 'nature',
      scene: { location: 'arena' },
      options: [
        { id: 'a', effects: [] },
        { id: 'b', effects: [] },
        { id: 'c', effects: [] },
        { id: 'd', effects: [] },
      ],
    },
    {
      id: 't.dilemma',
      phase: 'high_school',
      when: { flags: ['nature_chosen'] },
      scene: { location: 'hs_gym' },
      options: [
        {
          id: 'a',
          character: 'bold',
          check: { attributes: { threePoint: 1 }, difficulty: 60 },
          onSuccess: [{ gameResult: 'win' }],
          onFailure: [],
        },
        { id: 'b', character: 'worker', effects: [{ attribute: 'workEthic', delta: 1 }] },
        { id: 'c', character: 'loyal', effects: [] },
      ],
    },
  ],
});

function play(state: GameState, option: string): GameState {
  return prepareTurn(acknowledgeOutcome(choose(state, content, option)), content);
}

describe('nature du joueur (2.12)', () => {
  it('se choisit après le tout premier choix, puis colore les esprits', () => {
    let state = prepareTurn(newGame(gameOptions), content);
    expect(getTurnView(state, content)).toMatchObject({ event: { id: 't.first' } });
    state = play(state, 'a');
    const view = getTurnView(state, content);
    if (view.kind !== 'event') throw new Error('événement attendu');
    expect(view.event.id).toBe('nature.choice');
    expect(view.options.map((o) => o.nature)).toEqual([
      'gunslinger',
      'grinder',
      'floor_general',
      'soloist',
    ]);
    const chosen = choose(state, content, 'a');
    expect(chosen.personality.nature).toBe('gunslinger');
    expect(chosen.lastOutcome?.nature).toBe('gunslinger');
    state = prepareTurn(acknowledgeOutcome(chosen), content);

    const dilemma = getTurnView(state, content);
    if (dilemma.kind !== 'event') throw new Error('événement attendu');
    const spirits = dilemma.options.map((o) => o.spirit);
    // La gâchette : le cran est servi, l'effort desservi, la fidélité sans effet.
    expect(spirits[0]).toEqual({ word: 'instinct', stance: 'with' });
    expect(spirits[1]).toEqual({ word: 'patience', stance: 'against' });
    expect(spirits[2]).toBeUndefined();

    const after = choose(state, content, 'b');
    expect(after.lastOutcome?.spirit).toEqual({ word: 'patience', stance: 'against' });
    expect(after.personality.natureLog?.against).toEqual({ choices: 1, happy: 0 });
  });

  it('associe chaque nature à ses familles', () => {
    expect(stanceOf('floor_general', 'loyal')).toBe('with');
    expect(stanceOf('floor_general', 'star')).toBe('against');
    expect(stanceOf('soloist', 'leader')).toBe('against');
    expect(stanceOf('grinder', 'leader')).toBeUndefined();
    expect(stanceOf(undefined, 'bold')).toBeUndefined();
    expect(
      spiritWord(
        { id: 'a', effects: [{ money: 100 }], onSuccess: [], onFailure: [] } as never,
        'star',
      ),
    ).toBe('business');
  });
});
