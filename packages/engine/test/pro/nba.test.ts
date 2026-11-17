import { describe, expect, it } from 'vitest';
import {
  ContentPackSchema,
  acknowledgeOutcome,
  careerEpilogue,
  choose,
  contractYearsLeft,
  deserialize,
  getTurnView,
  marketValue,
  newGame,
  prepareTurn,
  serialize,
  type GameState,
} from '../../src';
import { gameOptions } from '../fixtures';

const opt = (id: string, effects: unknown[] = []) => ({ id, effects });
const event = (id: string, options: unknown[], when: Record<string, unknown> = {}, extra = {}) => ({
  id,
  phase: 'nba',
  when,
  scene: { location: 'arena' },
  options,
  ...extra,
});

const content = ContentPackSchema.parse({
  calendar: [
    {
      phase: 'nba',
      years: ['pro'],
      season: [
        { stage: 'regular_season', turns: 2, from: '10-22', to: '04-12', games: 82 },
        { stage: 'postseason', turns: 2, from: '04-18', to: '06-18' },
        { stage: 'offseason', turns: 1, from: '06-25', to: '07-15' },
      ],
    },
  ],
  events: [
    event('x.nba', [
      opt('a'),
      opt('b', [{ trade: true }]),
      opt('c', [{ setFlag: 'retire' }]),
      opt('d', [{ injure: 'severe' }]),
    ]),
    event(
      'x.fa',
      [opt('a'), opt('b'), opt('c'), opt('d')],
      { stage: ['offseason'], flags: ['free_agent'] },
      { weight: 100000, dynamic: 'free_agency' },
    ),
    event(
      'x.ext',
      [opt('a', [{ extension: 1 }]), opt('b'), opt('c'), opt('d')],
      { stage: ['offseason'], flags: ['extension_eligible'] },
      { weight: 100000 },
    ),
  ],
});

/** Un rookie du premier tour au début de sa première saison NBA. */
function rookie(seed = 'NBA', years = 4): GameState {
  const s = newGame({ ...gameOptions, seed });
  s.phase = 'nba';
  s.clock = { ...s.clock, season: '2031-32', yearIndex: 0, stepIndex: 0, turnInStep: 0 };
  s.pro.draft = { season: '2030-31', round: 1, pick: 10, teamId: 'nba.bos' };
  s.pro.contract = {
    kind: 'rookie_scale',
    teamId: 'nba.bos',
    startSeason: '2031-32',
    years,
    salary: 6_200_000,
    guaranteed: true,
  };
  for (const id of Object.keys(s.player.attributes) as (keyof typeof s.player.attributes)[]) {
    s.player.attributes[id] = 78;
  }
  return prepareTurn(s, content);
}
const play = (s: GameState, id = 'a') => acknowledgeOutcome(choose(s, content, id));

function playSeason(s: GameState, id = 'a'): GameState {
  const season = s.clock.season;
  while (s.clock.season === season && s.phase === 'nba') s = play(s, id);
  return s;
}

describe('contrats NBA', () => {
  it('compte les saisons restantes d’un contrat', () => {
    const contract = rookie().pro.contract!;
    expect(contractYearsLeft(contract, '2031-32')).toBe(4);
    expect(contractYearsLeft(contract, '2034-35')).toBe(1);
    expect(contractYearsLeft(contract, '2035-36')).toBe(0);
  });

  it('valorise un meilleur joueur et un joueur plus jeune', () => {
    const s = rookie();
    const young = marketValue(s, 24);
    expect(marketValue(s, 35)).toBeLessThan(young);
    for (const id of Object.keys(s.player.attributes) as (keyof typeof s.player.attributes)[]) {
      s.player.attributes[id] = 90;
    }
    expect(marketValue(s, 24)).toBeGreaterThan(young);
  });
});

describe('saison NBA', () => {
  it('joue 82 matchs, des séries de playoffs, puis enregistre la saison', () => {
    const s = playSeason(rookie());
    const season = s.career.seasons.at(-1)!;
    expect(season.phase).toBe('nba');
    expect(season.teamId).toBe('nba.bos');
    expect(season.wins + season.losses).toBe(82);
    expect(season.totals.games).toBeLessThanOrEqual(82);
    if (season.playoffs.qualified) {
      expect(season.playoffTotals!.games).toBeGreaterThanOrEqual(4);
      expect(season.playoffs.roundReached).toBeGreaterThanOrEqual(1);
    }
    expect(s.clock.season).toBe('2032-33');
  });

  it('transfère le joueur vers une autre équipe', () => {
    const s = play(rookie(), 'b');
    expect(s.pro.contract!.teamId).not.toBe('nba.bos');
    expect(s.flags).toContain('traded');
  });

  it('annonce le transfert : nouvelle équipe, raison, joueur échangé et rôle attendu', () => {
    const outcome = choose(rookie(), content, 'b').lastOutcome!;
    expect(outcome.teamChange).toMatchObject({ kind: 'trade', from: 'nba.bos' });
    expect(outcome.teamChange!.to).toBe(outcome.trade);
    expect(outcome.teamChange!.reason).toBeDefined();
    expect(outcome.teamChange!.counterpart?.lastName).toBeTruthy();
    expect(outcome.teamChange!.role).toBeDefined();
  });

  it('n’annonce rien quand le joueur reste dans son équipe', () => {
    expect(choose(rookie(), content, 'a').lastOutcome!.teamChange).toBeUndefined();
  });

  it('fait manquer des matchs à un joueur gravement blessé', () => {
    const s = play(rookie(), 'd');
    expect(s.lastOutcome).toBeUndefined();
    expect(s.pro.injury?.severity).toBe('severe');
    const next = play(s);
    const games = next.season!.games.slice(-41);
    expect(games.some((g) => g.line.min === 0)).toBe(true);
  });
});

describe('free agency, prolongation et fin de carrière', () => {
  it('propose des offres à la fin du contrat, puis fait signer le contrat choisi', () => {
    let s = rookie('FA', 1);
    while (getTurnView(s, content).kind === 'event' && s.pending?.eventId !== 'x.fa') s = play(s);
    expect(s.pending?.offers?.length).toBeGreaterThanOrEqual(2);
    const offer = s.pending!.offers!.find((o) => o.contract)!;
    s = play(s, offer.id);
    expect(s.pro.contract).toEqual(offer.contract);
    expect(s.pro.contract!.startSeason).toBe('2032-33');
    s = play(s);
    expect(s.phase).toBe('nba');
    expect(s.clock.season).toBe('2032-33');
  });

  it('prolonge un rookie après sa troisième saison', () => {
    let s = rookie('EXT', 4);
    s.clock.season = '2033-34';
    s = prepareTurn({ ...s, pending: undefined }, content);
    while (s.pending?.eventId !== 'x.ext') s = play(s);
    s = play(s, 'a');
    expect(s.pro.contract!.kind).not.toBe('rookie_scale');
    expect(s.pro.contract!.years).toBe(5);
  });

  it('met fin à la carrière sur décision du joueur, avec un épilogue', () => {
    const s = playSeason(rookie('RET'), 'c');
    expect(s.phase).toBe('retired');
    expect(s.pro.exit).toMatchObject({ kind: 'retired', reason: 'choice' });
    expect(getTurnView(s, content).kind).toBe('end_of_content');
    const epilogue = careerEpilogue(s);
    expect(epilogue.nbaSeasons).toBe(1);
    expect(epilogue.earned).toBeGreaterThan(0);
  });

  it('impose la retraite à 42 ans', () => {
    let s = rookie('OLD', 10);
    s.player.identity.birthDate = '1990-01-01';
    s = playSeason(s);
    expect(s.phase).toBe('retired');
    expect(s.pro.exit?.reason).toBe('age');
  });
});

describe('migration 0.9 → 0.10', () => {
  it('relance la partie d’un joueur arrivé en NBA', () => {
    const current = JSON.parse(serialize(rookie())).state;
    const v9 = {
      ...current,
      meta: { ...current.meta, schemaVersion: 9 },
      clock: { ...current.clock, yearIndex: 3 },
      pending: null,
    };
    delete v9.finances.earned;
    const body = JSON.stringify(v9);
    let hash = 0x811c9dc5;
    for (let i = 0; i < body.length; i++) {
      hash ^= body.charCodeAt(i);
      hash = Math.imul(hash, 0x01000193);
    }
    const migrated = deserialize(
      JSON.stringify({
        format: 'hardwood-destiny-save',
        checksum: (hash >>> 0).toString(16).padStart(8, '0'),
        state: v9,
      }),
    );
    expect(migrated.clock.yearIndex).toBe(0);
    expect(migrated.pending).toBeUndefined();
    expect(migrated.finances.earned).toBe(0);
  });
});
