import { describe, expect, it } from 'vitest';
import {
  ContentPackSchema,
  acknowledgeOutcome,
  choose,
  deserialize,
  getTurnView,
  newGame,
  prepareTurn,
  requiredOverall,
  commitChoices,
  serialize,
  starsFor,
  type GameState,
} from '../../src';
import { gameOptions, withBackground } from '../fixtures';

const option = (id: string, effects: unknown[] = []) => ({ id, effects });

const content = ContentPackSchema.parse({
  calendar: {
    phase: 'high_school',
    years: ['freshman', 'sophomore', 'junior', 'senior'],
    season: [
      { stage: 'preseason', turns: 1, from: '08-20', to: '11-25' },
      { stage: 'regular_season', turns: 1, from: '12-01', to: '02-20', games: 3 },
      { stage: 'postseason', turns: 1, from: '02-25', to: '03-20' },
    ],
  },
  events: [
    {
      id: 'x.school',
      phase: 'high_school',
      when: { schoolYear: ['freshman'] },
      weight: 100000,
      once: true,
      dynamic: 'school_choice',
      scene: { location: 'home' },
      options: ['a', 'b', 'c', 'd'].map((id) => option(id)),
    },
    {
      id: 'x.commit',
      phase: 'high_school',
      when: { schoolYear: ['senior'], stage: ['regular_season'], notFlags: ['committed'] },
      weight: 100000,
      once: true,
      dynamic: 'commitment',
      scene: { location: 'home' },
      options: ['a', 'b', 'c', 'd'].map((id) => option(id)),
    },
    {
      id: 'x.filler',
      phase: 'high_school',
      scene: { location: 'hs_gym' },
      options: [
        option('a'),
        option('b', [{ gpa: -4 }]),
        option('c', [{ transferSchool: 'national_prep' }]),
        option('d', [{ setFocus: 'academics' }]),
      ],
    },
  ],
});

const play = (s: GameState, id: string) => acknowledgeOutcome(choose(s, content, id));
const start = (seed = 'HS') => prepareTurn(newGame({ ...gameOptions, seed }), content);

describe('choix du lycée', () => {
  it('propose 4 lycées dont les locaux toujours accessibles', () => {
    const state = start();
    const view = getTurnView(state, content);
    expect(view.kind === 'event' && view.options).toHaveLength(4);
    if (view.kind !== 'event') return;
    expect(view.options[0]!.school?.kind).toBe('local');
    expect(view.options[0]!.available).toBe(true);
    expect(view.options[1]!.available).toBe(true);
    expect(view.options[3]!.school?.type).toBe('national_prep');
  });

  it('verrouille les prep schools pour un joueur trop faible', () => {
    const state = start();
    state.player.attributes = Object.fromEntries(
      Object.keys(state.player.attributes).map((k) => [k, 20]),
    ) as GameState['player']['attributes'];
    const weak = prepareTurn({ ...state, pending: undefined }, content);
    const view = getTurnView(weak, content);
    if (view.kind !== 'event') throw new Error();
    expect(view.options[3]!.locked).toBe('level');
    expect(() => choose(weak, content, 'd')).toThrow();
  });

  it('inscrit le joueur dans le lycée choisi', () => {
    const state = play(start(), 'a');
    expect(state.school?.id).toMatch(/^local\..+\.public$/);
    expect(state.flags).toContain('school_chosen');
  });

  it('exige un niveau plus élevé pour une prep school que pour un lycée public', () => {
    const prep = { kind: 'real', type: 'national_prep', profile: { level: 90 } } as never;
    const pub = { kind: 'real', type: 'public', profile: { level: 60 } } as never;
    expect(requiredOverall(prep)).toBeGreaterThan(requiredOverall(pub));
  });
});

describe('scolarité', () => {
  it('prive le joueur de match sous 2,0 de moyenne (no pass, no play)', () => {
    const state = play(start(), 'a'); // lycée
    // La moyenne tombe à 0 pendant la semaine de matchs : le joueur regarde depuis le banc.
    const week = choose(state, content, 'b').lastOutcome!;
    expect(week.games?.every((g) => g.line.min === 0)).toBe(true);
    expect(week.ineligible).toBe(true);
  });

  it('change la priorité de la saison', () => {
    const state = play(play(start(), 'a'), 'd');
    expect(state.academics.focus).toBe('academics');
  });

  it('calcule l’éligibilité NCAA à la fin du lycée et enregistre une moyenne par an', () => {
    let state = play(start(), 'a');
    while (state.pending) {
      const view = getTurnView(state, content);
      if (view.kind !== 'event') break;
      state = play(state, view.event.dynamic ? view.options[0]!.id : 'a');
    }
    expect(state.academics.yearGpas).toHaveLength(4);
    expect(state.academics.eligibility).toBeDefined();
    expect(state.flags).toContain(`ncaa_${state.academics.eligibility}`);
    expect(state.recruiting.committed).toBeDefined();
  });
});

describe('transfert', () => {
  it('change de lycée et remet à zéro les relations avec le nouveau coach', () => {
    let state = play(start(), 'a');
    state.relations.coach = 40;
    state = play(state, 'c');
    expect(state.school?.type).toBe('national_prep');
    expect(state.relations.coach).toBe(0);
    expect(state.flags).toContain('transferred');
  });
});

describe('recrutement', () => {
  it('attribue les étoiles par paliers', () => {
    expect(starsFor(40)).toBe(0);
    expect(starsFor(60)).toBe(2);
    expect(starsFor(90)).toBe(5);
  });
});

function signed(state: unknown): string {
  const body = JSON.stringify(state);
  let hash = 0x811c9dc5;
  for (let i = 0; i < body.length; i++) {
    hash ^= body.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return JSON.stringify({
    format: 'hardwood-destiny-save',
    checksum: (hash >>> 0).toString(16).padStart(8, '0'),
    state,
  });
}

describe('migration 0.5 → 0.6', () => {
  it('fait passer une saison freshman terminée à l’année sophomore', () => {
    const current = JSON.parse(serialize(start())).state;
    const v5 = {
      ...current,
      meta: { ...current.meta, schemaVersion: 5 },
      clock: {
        season: '2026-27',
        turnNumber: 9,
        calendarIndex: 4,
        turnInStep: 0,
        date: '2027-06-15',
      },
      pending: null,
      flags: ['hs_started', 'varsity', 'playoffs_missed'],
      season: {
        level: 'varsity',
        teamRating: 50,
        rosterRating: 47,
        role: 'rotation',
        schedule: [{ opponentCityId: 'in.fort-wayne', opponentRating: 48 }],
        games: [],
        playoffs: { qualified: false, roundReached: 0, champion: false },
      },
    };
    for (const key of ['school', 'academics', 'recruiting']) delete v5[key];
    const migrated = deserialize(signed(v5));
    expect(migrated.clock.season).toBe('2027-28');
    expect(migrated.season).toBeUndefined();
    expect(migrated.pending).toBeUndefined();
    expect(migrated.flags).not.toContain('playoffs_missed');
    expect(migrated.academics.yearGpas).toEqual([3]);
  });

  it('continue une carrière 0.5 dans le lycée du quartier', () => {
    const current = JSON.parse(serialize(start())).state;
    const v5 = {
      ...current,
      meta: { ...current.meta, schemaVersion: 5 },
      clock: {
        season: '2026-27',
        turnNumber: 3,
        calendarIndex: 1,
        turnInStep: 0,
        date: '2026-12-01',
      },
      season: {
        level: 'jv',
        teamRating: 40,
        rosterRating: 37,
        role: 'starter',
        schedule: [{ opponentCityId: 'in.fort-wayne', opponentRating: 40 }],
        games: [
          {
            opponentCityId: 'in.fort-wayne',
            opponentRating: 40,
            teamPts: 50,
            oppPts: 40,
            win: true,
            line: {
              games: 1,
              min: 20,
              pts: 8,
              fgm: 3,
              fga: 7,
              tpm: 0,
              tpa: 1,
              ftm: 2,
              fta: 2,
              reb: 3,
              ast: 1,
              stl: 0,
              blk: 0,
              tov: 1,
            },
          },
        ],
      },
    };
    for (const key of ['school', 'academics', 'recruiting']) delete v5[key];
    v5.season.schedule = [{ opponentId: 'in.fort-wayne', opponentRating: 40 }];
    const body = JSON.stringify(v5);
    let hash = 0x811c9dc5;
    for (let i = 0; i < body.length; i++) {
      hash ^= body.charCodeAt(i);
      hash = Math.imul(hash, 0x01000193);
    }
    const migrated = deserialize(
      JSON.stringify({
        format: 'hardwood-destiny-save',
        checksum: (hash >>> 0).toString(16).padStart(8, '0'),
        state: v5,
      }),
    );
    expect(migrated.school?.kind).toBe('local');
    expect(migrated.academics.gpa).toBe(3);
    expect(migrated.season?.games[0]?.opponentId).toBe('in.fort-wayne');
  });
});

describe('offre surprise des recruteurs', () => {
  it('ouvre parfois la prep school nationale à un joueur trop juste, bourse comprise', () => {
    let surprises = 0;
    let locked = 0;
    for (let i = 0; i < 300; i++) {
      const state = prepareTurn(newGame({ ...gameOptions, seed: `SURPRISE${i}` }), content);
      const prep = state.pending?.schools?.find((c) => c.id === 'd');
      if (prep?.surprise) {
        surprises++;
        expect(prep.locked).toBeUndefined();
        expect(prep.scholarship).toBe(true);
      } else if (prep?.locked === 'level') locked++;
    }
    const rate = surprises / (surprises + locked);
    expect(rate).toBeGreaterThan(0.04);
    expect(rate).toBeLessThan(0.18);
  });
});

describe('frais de scolarité', () => {
  it('verrouille un lycée trop cher sans bourse, et accorde une bourse aux talents', () => {
    const modest = prepareTurn(
      withBackground(newGame({ ...gameOptions, seed: 'TUITION' }), 'modest'),
      content,
    );
    const view = getTurnView(modest, content);
    if (view.kind !== 'event') throw new Error();
    const catholic = view.options[1]!;
    // Lycée catholique local : 12 000 $/an, au-delà des moyens d'une famille modeste.
    if (catholic.scholarship) expect(catholic.available).toBe(true);
    else expect(catholic.locked).toBe('tuition');

    const talented = { ...modest, pending: undefined };
    talented.player = {
      ...talented.player,
      attributes: Object.fromEntries(
        Object.keys(modest.player.attributes).map((k) => [k, 60]),
      ) as GameState['player']['attributes'],
    };
    const view2 = getTurnView(prepareTurn(talented, content), content);
    if (view2.kind !== 'event') throw new Error();
    expect(view2.options[1]!.scholarship).toBe(true);
    expect(view2.options[1]!.available).toBe(true);
  });
});

describe('engagement', () => {
  it('ne propose qu’une option par niveau sans université précise', () => {
    const state = start('COMMIT');
    state.recruiting.offers = [
      { tier: 'juco', turn: 1 },
      { tier: 'juco', turn: 2 },
      { tier: 'd2', turn: 3 },
      { tier: 'power', turn: 4, teamId: 'ncaa.duke' },
    ];
    const targets = commitChoices(state).map((c) => c.teamId ?? c.target);
    expect(targets).toEqual(['ncaa.duke', 'd2', 'juco', 'prep_year']);
  });
});
