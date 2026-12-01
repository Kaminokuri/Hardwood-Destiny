import { describe, expect, it } from 'vitest';
import {
  ContentPackSchema,
  balance,
  acknowledgeOutcome,
  boardRank,
  choose,
  deserialize,
  newGame,
  prepareTurn,
  rookieScale,
  serialize,
  Rng,
  type GameState,
} from '../../src';
import { endOfYear } from '../../src/career/transitions';
import { gameOptions } from '../fixtures';

const event = (
  id: string,
  phase: string,
  options: unknown[],
  when: Record<string, unknown> = {},
) => ({
  id,
  phase,
  when,
  scene: { location: 'hs_gym' },
  options,
});
const opt = (id: string, effects: unknown[] = []) => ({ id, effects });

const content = ContentPackSchema.parse({
  calendar: [
    {
      phase: 'draft',
      years: ['draft'],
      season: [
        { stage: 'draft_night', turns: 1, from: '06-25', to: '06-26' },
        { stage: 'summer_league', turns: 1, from: '07-10', to: '07-20' },
      ],
    },
    {
      phase: 'g_league',
      years: ['pro', 'pro', 'pro', 'pro', 'pro'],
      season: [
        { stage: 'regular_season', turns: 1, from: '11-08', to: '03-25', games: 4 },
        { stage: 'offseason', turns: 1, from: '04-20', to: '06-10' },
      ],
    },
  ],
  events: [
    event('x.draft', 'draft', [
      opt('a'),
      opt('b', [{ setFlag: 'contract_two_way' }]),
      opt('c', [{ setFlag: 'contract_overseas' }]),
      opt('d', [{ draftStock: 60 }]),
    ]),
    event('x.gl', 'g_league', [
      opt('a'),
      opt('b', [{ callUp: true }]),
      opt('c', [{ setFlag: 'contract_nba' }]),
      opt('d'),
    ]),
  ],
});

/** Un joueur qui arrive à la draft (comme après sa dernière saison universitaire). */
function atDraft(seed = 'PRO'): GameState {
  const s = newGame({ ...gameOptions, seed });
  s.phase = 'draft';
  s.clock = { ...s.clock, season: '2031-32', yearIndex: 0, stepIndex: 0, turnInStep: 0 };
  return prepareTurn(s, content);
}
const play = (s: GameState, id = 'a') => acknowledgeOutcome(choose(s, content, id));

describe('draft', () => {
  it('classe les joueurs sur un « big board » cohérent', () => {
    const { lottery, firstRound, secondRound } = balance.draft;
    expect(boardRank(lottery + 10)).toBe(1);
    expect(boardRank(lottery)).toBe(14);
    expect(boardRank(firstRound)).toBe(30);
    expect(boardRank(secondRound)).toBe(60);
    expect(boardRank(secondRound - 10)).toBeGreaterThan(60);
  });

  it('suit l’échelle des salaires rookies', () => {
    expect(rookieScale(1)).toBe(13_800_000);
    expect(rookieScale(30)).toBe(2_600_000);
    expect(rookieScale(12)).toBeLessThan(rookieScale(11));
  });

  it('fait drafter au 1er tour un joueur à la cote énorme, avec un contrat rookie garanti', () => {
    const drafted = choose(atDraft(), content, 'd');
    expect(drafted.lastOutcome?.draft).toMatchObject({ round: 1 });
    expect(drafted.pro.draft?.teamId).toMatch(/^nba\./);
    const signed = play(acknowledgeOutcome(drafted), 'a');
    expect(signed.phase).toBe('nba');
    expect(signed.pro.contract?.kind).toBe('rookie_scale');
    expect(signed.pro.contract?.guaranteed).toBe(true);
    expect(signed.pro.contract?.salary).toBe(rookieScale(signed.pro.draft!.pick));
  });

  it('laisse un joueur modeste non drafté, qui part en G League', () => {
    let s = play(atDraft(), 'a');
    expect(s.pro.undrafted).toBe(true);
    s = play(s, 'a');
    expect(s.phase).toBe('g_league');
    expect(s.pro.contract?.kind).toBe('g_league');
    expect(s.pro.gLeagueTeamId).toMatch(/^gl\./);
  });

  it('respecte les choix de contrat : two-way ou étranger', () => {
    const twoWay = play(play(atDraft(), 'a'), 'b');
    expect(twoWay.pro.contract?.kind).toBe('two_way');
    expect(twoWay.pro.contract?.teamId).toMatch(/^nba\./);
    // Partir à l'étranger : la carrière continue dans un club européen, en euros.
    const abroad = play(play(atDraft(), 'a'), 'c');
    expect(abroad.phase).toBe('euro_pro');
    expect(abroad.europe?.clubId).toMatch(/^eu\./);
    expect(abroad.finances.currency).toBe('EUR');
  });
});

describe('G League', () => {
  const inGLeague = () => play(play(atDraft(), 'a'), 'a');

  it('joue des matchs de 48 minutes et verse un salaire', () => {
    const s = inGLeague();
    const week = choose(s, content, 'a').lastOutcome!;
    expect(week.games).toHaveLength(4);
    const ledger = acknowledgeOutcome(choose(s, content, 'a')).finances.ledger;
    expect(ledger.some((e) => e.label === 'salary' && e.amount > 0)).toBe(true);
    expect(Math.max(...week.games!.map((g) => g.teamPts))).toBeGreaterThan(80);
  });

  it('paie un contrat de 10 jours lors d’un appel en NBA', () => {
    const s = play(inGLeague(), 'b');
    expect(s.pro.callUps).toBe(1);
    expect(s.finances.ledger.some((e) => e.label === 'ten_day')).toBe(true);
  });

  it('signe en NBA à l’intersaison, avec le niveau requis', () => {
    let s = play(inGLeague(), 'a');
    for (const id of Object.keys(s.player.attributes) as (keyof typeof s.player.attributes)[]) {
      s.player.attributes[id] = balance.gLeague.nbaContractMinOverall + 5;
    }
    s = play(s, 'c');
    expect(s.phase).toBe('nba');
    expect(s.pro.contract?.kind).toBe('standard');
  });

  it('part en Europe après cinq saisons sans contrat NBA', () => {
    let s = inGLeague();
    for (let i = 0; i < 10 && s.phase === 'g_league'; i++) s = play(s, 'a');
    expect(s.phase).toBe('euro_pro');
    expect(s.pro.gLeagueSeasons).toBe(5);
    expect(s.flags).toContain('gleague_exhausted');
  });
});

describe('migration 0.8 → 0.9', () => {
  it('fait vivre la draft à un joueur qui l’attendait, l’année de sa dernière saison', () => {
    const current = JSON.parse(serialize(atDraft())).state;
    const v8 = {
      ...current,
      meta: { ...current.meta, schemaVersion: 8 },
      phase: 'draft',
      clock: { ...current.clock, season: '2032-33', yearIndex: 4, stepIndex: 0 },
      pending: null,
    };
    delete v8.pro;
    const body = JSON.stringify(v8);
    let hash = 0x811c9dc5;
    for (let i = 0; i < body.length; i++) {
      hash ^= body.charCodeAt(i);
      hash = Math.imul(hash, 0x01000193);
    }
    const migrated = deserialize(
      JSON.stringify({
        format: 'hardwood-destiny-save',
        checksum: (hash >>> 0).toString(16).padStart(8, '0'),
        state: v8,
      }),
    );
    expect(migrated.clock.season).toBe('2031-32');
    expect(migrated.clock.yearIndex).toBe(0);
    expect(migrated.pro.draftStock).toBe(0);
    expect(migrated.pending).toBeUndefined();
  });
});

describe('G League vers la NBA', () => {
  it('honore toujours un contrat NBA accepté à l’intersaison', () => {
    const s = play(play(atDraft(), 'a'), 'a');
    expect(s.phase).toBe('g_league');
    s.flags.push('contract_nba');
    for (const id of Object.keys(s.player.attributes) as (keyof typeof s.player.attributes)[]) {
      s.player.attributes[id] = 40;
    }
    endOfYear(s, Rng.fromSeed('gl'));
    expect(s.phase).toBe('nba');
  });
});
