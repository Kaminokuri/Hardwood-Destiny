import { describe, expect, it } from 'vitest';
import {
  ContentPackSchema,
  acknowledgeOutcome,
  choose,
  getTurnView,
  newGame,
  prepareTurn,
  type GameState,
} from '../src';
import { gameOptions, setup } from './fixtures';

const content = ContentPackSchema.parse({
  calendar: {
    phase: 'high_school',
    years: ['freshman'],
    season: [{ stage: 'preseason', turns: 6, from: '08-20', to: '11-25' }],
  },
  events: [
    {
      id: 'x.shop',
      phase: 'high_school',
      scene: { location: 'home' },
      options: [
        { id: 'a', effects: [] },
        { id: 'b', cost: 1000000, effects: [] },
        { id: 'c', cost: 100, effects: [{ subscribe: 'trainer' }] },
        { id: 'd', effects: [{ setJob: 'fast_food' }, { money: 50 }] },
      ],
    },
  ],
});

const start = (background: 'modest' | 'middle' | 'wealthy' = 'middle'): GameState =>
  prepareTurn(newGame({ ...gameOptions, setup: { ...setup, background } }), content);
const play = (s: GameState, id: string) => acknowledgeOutcome(choose(s, content, id));

describe('argent', () => {
  it('donne une épargne et un argent de poche selon le milieu', () => {
    expect(start('modest').finances.cash).toBeLessThan(start('middle').finances.cash);
    expect(start('middle').finances.cash).toBeLessThan(start('wealthy').finances.cash);
    const after = play(start('wealthy'), 'a');
    expect(after.finances.cash).toBe(start('wealthy').finances.cash + 500);
    expect(after.finances.ledger.at(-1)).toMatchObject({ label: 'allowance', amount: 500 });
  });

  it('grise une option trop chère et refuse de la jouer', () => {
    const state = start();
    const view = getTurnView(state, content);
    if (view.kind !== 'event') throw new Error();
    expect(view.options.find((o) => o.id === 'b')).toMatchObject({
      available: false,
      cost: 1000000,
    });
    expect(() => choose(state, content, 'b')).toThrow();
  });

  it('déduit le prix et le coût mensuel des services, et résilie ce qu’on ne peut plus payer', () => {
    let state = play(start('modest'), 'c'); // 200 $ − 100 (achat) + 40 (poche) − 250 (préparateur) : résilié
    expect(state.finances.services).toEqual([]);
    state = start('wealthy');
    state = play(state, 'c');
    expect(state.finances.services).toEqual(['trainer']);
    const outcome = choose(state, content, 'a').lastOutcome!;
    expect(outcome.money?.delta).toBe(500 - 250);
  });

  it('fait gagner de l’argent et fatiguer avec un petit boulot', () => {
    const before = start('middle');
    const after = play(before, 'd');
    expect(after.finances.job).toBe('fast_food');
    expect(after.finances.cash).toBe(before.finances.cash + 50 + 150 + 220);
    expect(after.status.fatigue).toBeGreaterThanOrEqual(before.status.fatigue - 8 + 5 - 1);
  });
});
