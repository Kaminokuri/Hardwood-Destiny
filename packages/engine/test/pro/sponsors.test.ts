import { describe, expect, it } from 'vitest';
import {
  ContentPackSchema,
  acknowledgeOutcome,
  appeal,
  choose,
  deserialize,
  newGame,
  prepareTurn,
  serialize,
  sponsorIncome,
  type GameState,
} from '../../src';
import { gameOptions } from '../fixtures';

const opt = (id: string, effects: unknown[] = []) => ({ id, effects });

const content = ContentPackSchema.parse({
  calendar: [
    {
      phase: 'nba',
      years: ['pro'],
      season: [
        { stage: 'preseason', turns: 2, from: '10-01', to: '10-20' },
        { stage: 'regular_season', turns: 2, from: '10-22', to: '04-12', games: 82 },
        { stage: 'postseason', turns: 2, from: '04-18', to: '06-18' },
      ],
    },
  ],
  events: [
    {
      id: 'x.offers',
      phase: 'nba',
      when: { flags: ['sponsor_interest'] },
      weight: 100000,
      dynamic: 'sponsor_offer',
      scene: { location: 'arena' },
      options: [opt('a'), opt('b'), opt('c'), opt('d')],
    },
    {
      id: 'x.any',
      phase: 'nba',
      scene: { location: 'arena' },
      options: [opt('a'), opt('b', [{ image: -60 }]), opt('c', [{ sponsorRaise: 0.5 }]), opt('d')],
    },
  ],
});

/** Une star NBA très populaire, en début de saison. */
function star(seed = 'SP', reputation = 100): GameState {
  const s = newGame({ ...gameOptions, seed });
  s.phase = 'nba';
  s.clock = { ...s.clock, season: '2032-33', yearIndex: 0, stepIndex: 0, turnInStep: 0 };
  s.status.reputation = reputation;
  s.pro.contract = {
    kind: 'standard',
    teamId: 'nba.lal',
    startSeason: '2032-33',
    years: 4,
    salary: 30_000_000,
    guaranteed: true,
  };
  s.career.seasons.push({
    season: '2031-32',
    schoolYear: 'pro',
    phase: 'nba',
    teamId: 'nba.lal',
    level: 'varsity',
    role: 'star',
    wins: 55,
    losses: 27,
    totals: {
      ...s.career.seasons[0]?.totals,
      games: 80,
      min: 2800,
      pts: 2200,
      fgm: 800,
      fga: 1600,
      tpm: 150,
      tpa: 400,
      ftm: 450,
      fta: 520,
      reb: 600,
      ast: 500,
      stl: 90,
      blk: 40,
      tov: 200,
    },
    awards: ['all_star', 'all_nba'],
    playoffs: { qualified: true, roundReached: 2, champion: false },
  });
  s.flags.push('sponsor_interest');
  return prepareTurn(s, content);
}
const play = (s: GameState, id = 'a') => acknowledgeOutcome(choose(s, content, id));

describe('popularité et offres des marques', () => {
  it('rend une star très populaire et un inconnu sans intérêt', () => {
    expect(appeal(star())).toBeGreaterThanOrEqual(85);
    const unknown = star('SP2', 20);
    unknown.career.seasons[0]!.role = 'bench';
    unknown.career.seasons[0]!.awards = [];
    expect(appeal(unknown)).toBeLessThan(40);
  });

  it('propose des marques, puis signe le contrat choisi et le paie chaque tour', () => {
    let s = star();
    expect(s.pending?.eventId).toBe('x.offers');
    const offers = s.pending!.sponsorOffers!;
    expect(offers.filter((o) => o.contract).length).toBeGreaterThanOrEqual(2);
    expect(offers.at(-1)?.negotiate).toBe(true);
    const chosen = offers[0]!.contract!;
    s = play(s, 'a');
    expect(s.sponsors.contracts).toContainEqual(chosen);
    expect(s.flags).toContain('sponsored');
    expect(sponsorIncome(s).contracts).toBe(chosen.annual);
    expect(s.finances.ledger.some((e) => e.label === 'sponsors' && e.amount > 0)).toBe(true);
  });

  it('ne propose jamais deux contrats dans une même catégorie', () => {
    let s = star('SP3');
    for (let i = 0; i < 6; i++) s = play(s, 'a');
    const active = s.sponsors.contracts.map((c) => c.category);
    expect(new Set(active).size).toBe(active.length);
  });
});

describe('image et clause morale', () => {
  it('fait rompre un contrat après un scandale', () => {
    let s = play(star('SP4'), 'a');
    expect(s.sponsors.contracts.length).toBe(1);
    while (s.pending?.eventId !== 'x.any') s = play(s, 'a');
    s = choose(s, content, 'b');
    expect(s.lastOutcome?.sponsor?.dropped).toBeDefined();
    expect(s.sponsors.dropped).toBe(1);
  });

  it('revalorise le principal contrat', () => {
    let s = play(star('SP5'), 'a');
    const before = s.sponsors.contracts[0]!.annual;
    while (s.pending?.eventId !== 'x.any') s = play(s, 'a');
    s = play(s, 'c');
    expect(s.sponsors.contracts[0]!.annual).toBeGreaterThan(before);
  });
});

describe('migration 0.10 → 0.11', () => {
  it('ajoute les sponsors à une ancienne sauvegarde', () => {
    const current = JSON.parse(serialize(star())).state;
    const v10 = { ...current, meta: { ...current.meta, schemaVersion: 10 } };
    delete v10.sponsors;
    const body = JSON.stringify(v10);
    let hash = 0x811c9dc5;
    for (let i = 0; i < body.length; i++) {
      hash ^= body.charCodeAt(i);
      hash = Math.imul(hash, 0x01000193);
    }
    const migrated = deserialize(
      JSON.stringify({
        format: 'hardwood-destiny-save',
        checksum: (hash >>> 0).toString(16).padStart(8, '0'),
        state: v10,
      }),
    );
    expect(migrated.sponsors.contracts).toEqual([]);
    expect(migrated.sponsors.image).toBe(65);
  });
});
