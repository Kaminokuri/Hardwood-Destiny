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
import { gameOptions, setup, withBackground } from '../fixtures';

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
  prepareTurn(withBackground(newGame({ ...gameOptions, setup }), background), content);
const play = (s: GameState, id: string) => acknowledgeOutcome(choose(s, content, id));

/** Dépenses écrites comme des effets : achat certain, et pari qui peut coûter plus qu'on a. */
const spending = ContentPackSchema.parse({
  calendar: content.calendar,
  events: [
    {
      id: 'x.spend',
      phase: 'high_school',
      scene: { location: 'home' },
      options: [
        { id: 'a', effects: [{ money: -300 }, { status: 'morale', delta: 2 }] },
        { id: 'b', effects: [{ money: -100000 }] },
        {
          id: 'c',
          check: { attributes: { composure: 1 }, difficulty: 99 },
          onSuccess: [{ money: 5000 }],
          onFailure: [{ money: -100000 }],
        },
        { id: 'd', effects: [{ subscribe: 'physio' }] },
      ],
    },
  ],
});
const playSpending = (s: GameState, id: string) => acknowledgeOutcome(choose(s, spending, id));
const startSpending = (background: 'modest' | 'middle' | 'wealthy' = 'middle'): GameState =>
  prepareTurn(withBackground(newGame({ ...gameOptions, setup }), background), spending);

describe('dépenses et détail des mouvements', () => {
  it('traite une dépense certaine comme un prix : affiché, exigé et débité une seule fois', () => {
    const state = startSpending('middle'); // 800 $
    const view = getTurnView(state, spending);
    if (view.kind !== 'event') throw new Error();
    expect(view.options.find((o) => o.id === 'a')).toMatchObject({ available: true, cost: 300 });
    expect(view.options.find((o) => o.id === 'b')).toMatchObject({ available: false });
    const after = playSpending(state, 'a');
    expect(after.finances.cash).toBe(800 - 300 + 150);
    expect(after.finances.ledger.filter((e) => e.amount === -300)).toHaveLength(1);
    expect(after.finances.ledger.find((e) => e.amount === -300)?.label).toBe('cost:x.spend');
  });

  it('ne laisse jamais une perte faire passer le solde sous zéro', () => {
    const after = playSpending(startSpending('middle'), 'c');
    expect(after.finances.cash).toBeGreaterThanOrEqual(0);
    expect(after.finances.ledger.find((e) => e.amount < 0)?.label).toBe('loss:x.spend');
  });

  it('détaille chaque gain et chaque dépense du tour, avec sa raison', () => {
    let state = playSpending(startSpending('wealthy'), 'd'); // abonnement au kiné
    const outcome = choose(state, spending, 'a').lastOutcome!;
    const labels = outcome.money!.entries!.map((e) => [e.label, e.amount]);
    expect(labels).toEqual(
      expect.arrayContaining([
        ['cost:x.spend', -300],
        ['allowance', 500],
        ['service.physio', -150],
      ]),
    );
    const sum = outcome.money!.entries!.reduce((s, e) => s + e.amount, 0);
    expect(sum).toBe(outcome.money!.delta);
    state = acknowledgeOutcome(choose(state, spending, 'a'));
    expect(state.finances.services).toContain('physio');
  });
});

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
