import { describe, expect, it } from 'vitest';
import {
  ContentPackSchema,
  balance,
  acknowledgeOutcome,
  choose,
  getTurnView,
  newGame,
  prepareTurn,
  successChance,
  type GameState,
} from '../../src';
import { gameOptions } from '../fixtures';

const content = ContentPackSchema.parse({
  calendar: {
    phase: 'high_school',
    years: ['freshman'],
    season: [{ stage: 'preseason', turns: 5, from: '11-01', to: '11-30' }],
  },
  events: [
    {
      id: 't.intro',
      phase: 'high_school',
      weight: 1000,
      once: true,
      scene: { location: 'school' },
      options: [
        { id: 'a', effects: [{ attribute: 'threePoint', delta: 3 }, { setFlag: 'started' }] },
        { id: 'b', effects: [{ status: 'morale', delta: -500 }, { setFlag: 'started' }] },
        {
          id: 'c',
          effects: [{ setFlag: 'started' }, { followUp: 't.sequel', inTurns: 2 }],
        },
        { id: 'd', requires: { flags: ['never'] }, effects: [] },
      ],
    },
    {
      id: 't.repeat',
      phase: 'high_school',
      when: { flags: ['started'] },
      cooldown: 2,
      scene: { location: 'hs_gym' },
      options: [
        {
          id: 'a',
          check: { attributes: { threePoint: 1 }, difficulty: 50 },
          onSuccess: [{ relation: 'coach', delta: 5 }],
          onFailure: [{ status: 'fatigue', delta: 5 }],
        },
        { id: 'b', effects: [] },
      ],
    },
    {
      id: 't.filler',
      phase: 'high_school',
      when: { flags: ['started'] },
      scene: { location: 'home' },
      options: [
        { id: 'a', effects: [] },
        { id: 'b', effects: [] },
      ],
    },
    {
      id: 't.sequel',
      phase: 'high_school',
      followUpOnly: true,
      once: true,
      scene: { location: 'hs_gym' },
      options: [
        { id: 'a', effects: [] },
        { id: 'b', effects: [] },
      ],
    },
  ],
});

const start = (): GameState => prepareTurn(newGame(gameOptions), content);

function play(state: GameState, optionId: string): GameState {
  return acknowledgeOutcome(choose(state, content, optionId));
}

describe('déroulé des tours', () => {
  it('prépare un premier événement et l’enregistre dans l’état', () => {
    const state = start();
    expect(state.pending).toEqual({ eventId: 't.intro' });
    expect(prepareTurn(state, content)).toBe(state);
    const view = getTurnView(state, content);
    expect(view.kind === 'event' && view.number).toBe(1);
  });

  it('grise les options dont la condition n’est pas remplie et refuse de les jouer', () => {
    const state = start();
    const view = getTurnView(state, content);
    expect(view.kind === 'event' && view.options.find((o) => o.id === 'd')?.available).toBe(false);
    expect(() => choose(state, content, 'd')).toThrow();
  });

  it('applique les effets, bornés, et affiche les variations réelles', () => {
    const before = start();
    const after = choose(before, content, 'a');
    // +3 par le choix, éventuellement +1 par la progression du tour (affichée à part).
    const gained = after.player.attributes.threePoint - before.player.attributes.threePoint;
    const progressed =
      after.lastOutcome?.progression?.find((c) => c.id === 'threePoint')?.delta ?? 0;
    // Le poids des choix est réglable (fichier d'équilibre) : +3 dans le contenu, modulé par la
    // forme du joueur (±25 %).
    const nominal = 3 * balance.progression.choiceImpact;
    const chosen = after.lastOutcome?.changes.find((c) => c.id === 'threePoint')?.delta ?? 0;
    expect(chosen).toBeGreaterThanOrEqual(Math.round(nominal * 0.75));
    expect(chosen).toBeLessThanOrEqual(Math.round(nominal * 1.25));
    expect(gained).toBe(chosen + progressed);
    expect(after.lastOutcome?.changes).toEqual([
      { kind: 'attribute', id: 'threePoint', delta: chosen },
    ]);
    expect(after.flags).toContain('started');

    const crushed = choose(start(), content, 'b');
    expect(crushed.status.morale).toBe(0);
    expect(crushed.lastOutcome?.changes[0]?.delta).toBe(-before.status.morale);
  });

  it('est déterministe : même état + même choix = même résultat (Ironman)', () => {
    let a = start();
    let b = start();
    for (let i = 0; i < 4; i++) {
      a = play(a, 'a');
      b = play(b, 'a');
    }
    expect(a).toEqual(b);
  });

  it('exige de valider le résultat avant de rejouer', () => {
    const state = choose(start(), content, 'a');
    expect(() => choose(state, content, 'a')).toThrow();
    expect(acknowledgeOutcome(state).lastOutcome).toBeUndefined();
  });

  it('déclenche les suites programmées à l’échéance', () => {
    let state = play(start(), 'c'); // tour 1 : suite prévue pour le tour 3
    const seen: string[] = [];
    while (state.pending) {
      seen.push(state.pending.eventId);
      state = play(state, 'b');
    }
    expect(seen[1]).toBe('t.sequel');
    expect(seen.filter((id) => id === 't.sequel')).toHaveLength(1);
  });

  it('respecte les délais de réapparition et les événements uniques', () => {
    for (let s = 0; s < 30; s++) {
      let state = prepareTurn(newGame({ ...gameOptions, seed: `CD${s}` }), content);
      const turns: string[] = [];
      while (state.pending) {
        turns.push(state.pending.eventId);
        state = play(state, turns.length === 1 ? 'a' : 'b');
      }
      expect(turns.filter((id) => id === 't.intro')).toHaveLength(1);
      turns.forEach((id, i) => {
        if (id === 't.repeat') expect(turns.slice(i + 1, i + 2)).not.toContain('t.repeat');
      });
    }
  });

  it('termine le contenu après les tours du calendrier', () => {
    let state = start();
    for (let i = 0; i < 5; i++) state = play(state, 'b');
    expect(state.pending).toBeNull();
    expect(getTurnView(state, content).kind).toBe('end_of_content');
    expect(state.log).toHaveLength(5);
  });
});

describe('tests de réussite', () => {
  it('reste entre 5 % et 95 % et suit le niveau du joueur', () => {
    const state = start();
    const check = { attributes: { threePoint: 1 }, difficulty: 50 };
    const weak = JSON.parse(JSON.stringify(state)) as GameState;
    weak.player.attributes.threePoint = 10;
    const strong = JSON.parse(JSON.stringify(state)) as GameState;
    strong.player.attributes.threePoint = 90;
    expect(successChance(weak, check)).toBe(0.05);
    expect(successChance(strong, check)).toBe(0.95);
    const even = JSON.parse(JSON.stringify(state)) as GameState;
    even.player.attributes.threePoint = 50;
    even.status.morale = 50;
    even.status.fatigue = 0;
    // À niveau égal : 50 %, à la forme du jour près (±10 % au plus).
    expect(Math.abs(successChance(even, check) - 0.5)).toBeLessThanOrEqual(0.1);
  });
});

describe('choix qui s’adaptent au contexte', () => {
  it('rend une même option plus sûre quand la relation avec le personnage est bonne', () => {
    const check = { attributes: { threePoint: 1 }, difficulty: 50 };
    const base = start();
    base.player.attributes.threePoint = 50;
    const trusted = JSON.parse(JSON.stringify(base)) as GameState;
    trusted.relations.coach = 80;
    const distrusted = JSON.parse(JSON.stringify(base)) as GameState;
    distrusted.relations.coach = -80;
    const scene = { with: 'coach' as const };
    expect(successChance(trusted, check, scene)).toBeGreaterThan(
      successChance(distrusted, check, scene) + 0.15,
    );
    // Hors de la présence du coach, la relation ne compte pas.
    expect(successChance(trusted, check)).toBeCloseTo(successChance(distrusted, check), 5);
  });

  it('fait moins progresser un joueur épuisé', () => {
    const fresh = start();
    fresh.status.fatigue = 0;
    const tired = JSON.parse(JSON.stringify(fresh)) as GameState;
    tired.status.fatigue = 90;
    const gain = (s: GameState) =>
      choose(s, content, 'a').lastOutcome?.changes.find((c) => c.id === 'threePoint')?.delta ?? 0;
    expect(gain(tired)).toBeLessThan(gain(fresh));
  });
});
