import { describe, expect, it } from 'vitest';
import { Rng, newGame, type GameState } from '../src';
import { euroOffers, acceptEuroOffer, needsContractDecision } from '../src/career/contracts';
import { euroAwards, simulateCup } from '../src/career/europeSeason';
import { clubCoach } from '../src/career/staff';
import { endOfYear } from '../src/career/transitions';
import { frGameOptions } from './fixtures';

/** Joueur français pro, d'un niveau donné, dans un club donné. */
function pro(overall: number, clubId = 'eu.nancy', age = 25): GameState {
  const s = newGame({ ...frGameOptions, seed: `PRO-${overall}-${clubId}` });
  s.phase = 'euro_pro';
  s.clock.season = `${2026 + (age - 14)}-${String((27 + age - 14) % 100).padStart(2, '0')}`;
  s.world!.season = s.clock.season;
  for (const id of Object.keys(s.player.attributes) as (keyof typeof s.player.attributes)[]) {
    s.player.attributes[id] = overall;
  }
  s.europe = {
    ...s.europe!,
    track: 'academy',
    clubId,
    level: 'pro',
    proSeasons: 3,
    contract: { kind: 'pro', clubId, startSeason: s.clock.season, years: 1, salary: 80_000 },
  };
  return s;
}

describe('coupes d’Europe', () => {
  it('va plus loin avec une équipe plus forte', () => {
    const rounds = (rating: number) => {
      const rng = Rng.fromSeed(`cup-${rating}`);
      let total = 0;
      for (let i = 0; i < 400; i++) {
        const order = ['groups', 'playoffs', 'semi', 'final', 'champion'];
        total += order.indexOf(simulateCup('euroleague', rating, rng).round);
      }
      return total;
    };
    expect(rounds(76)).toBeGreaterThan(rounds(66));
  });
});

describe('distinctions européennes', () => {
  it('récompense un joueur dominant plus facilement dans une ligue plus faible', () => {
    const s = pro(80);
    const season = {
      totals: {
        games: 30,
        min: 900,
        pts: 600,
        fgm: 220,
        fga: 420,
        tpm: 50,
        tpa: 130,
        ftm: 110,
        fta: 130,
        reb: 180,
        ast: 150,
        stl: 40,
        blk: 20,
        tov: 60,
      },
      wins: 22,
      losses: 8,
      role: 'star',
    };
    const count = (roster: number) => {
      const rng = Rng.fromSeed(`awards-${roster}`);
      let mvps = 0;
      for (let i = 0; i < 200; i++)
        if (euroAwards(s, season, roster, rng).includes('euro_mvp')) mvps++;
      return mvps;
    };
    expect(count(62)).toBeGreaterThan(count(74));
  });
});

describe('contrats en Europe', () => {
  it('propose une prolongation, et la retraite après 32 ans', () => {
    const offers = euroOffers(pro(70, 'eu.nancy', 33), Rng.fromSeed('vieux'));
    expect(offers.some((o) => o.kind === 'retire')).toBe(true);
    expect(offers.at(-1)!.id).toBe('d');
  });

  it('attire les grands clubs, y compris étrangers, vers un joueur de très haut niveau', () => {
    const s = pro(82, 'eu.asvel');
    s.career.seasons.push({
      season: s.clock.season,
      schoolYear: 'pro',
      level: 'varsity',
      role: 'star',
      wins: 20,
      losses: 10,
      totals: {
        games: 30,
        min: 0,
        pts: 0,
        fgm: 0,
        fga: 0,
        tpm: 0,
        tpa: 0,
        ftm: 0,
        fta: 0,
        reb: 0,
        ast: 0,
        stl: 0,
        blk: 0,
        tov: 0,
      },
      playoffs: { qualified: true, roundReached: 1, champion: false },
    });
    const offers = euroOffers(s, Rng.fromSeed('star'));
    expect(offers.some((o) => o.kind === 'pro' && o.clubId !== 'eu.asvel')).toBe(true);
  });

  it('ne fait pas monter de deux divisions un joueur qui n’était pas titulaire', () => {
    const s = pro(78, 'eu.cfbb');
    s.world!.leagues['fr.nm1']!.push('eu.cfbb');
    s.career.seasons.push({
      season: s.clock.season,
      schoolYear: 'pro',
      level: 'varsity',
      role: 'bench',
      wins: 10,
      losses: 20,
      totals: {
        games: 30,
        min: 0,
        pts: 0,
        fgm: 0,
        fga: 0,
        tpm: 0,
        tpa: 0,
        ftm: 0,
        fta: 0,
        reb: 0,
        ast: 0,
        stl: 0,
        blk: 0,
        tov: 0,
      },
      playoffs: { qualified: false, roundReached: 0, champion: false },
    });
    const offers = euroOffers(s, Rng.fromSeed('banc'));
    const betclic = s.world!.leagues['fr.betclic']!;
    expect(offers.some((o) => o.kind === 'pro' && betclic.includes(o.clubId!))).toBe(false);
  });

  it('applique la décision à la saison suivante', () => {
    const s = pro(70);
    expect(needsContractDecision(s)).toBe(true);
    const offer = euroOffers(s, Rng.fromSeed('choix')).find((o) => o.kind === 'stay')!;
    acceptEuroOffer(s, offer);
    endOfYear(s, Rng.fromSeed('fin'));
    expect(s.europe!.clubId).toBe('eu.nancy');
    expect(s.europe!.contract?.startSeason).toBe(s.clock.season);
    expect(s.europe!.proSeasons).toBe(4);
  });

  it('prend sa retraite quand le joueur le décide', () => {
    const s = pro(65, 'eu.nancy', 35);
    acceptEuroOffer(s, { id: 'c', kind: 'retire' });
    endOfYear(s, Rng.fromSeed('retraite'));
    expect(s.phase).toBe('retired');
  });
});

describe('entraîneurs', () => {
  it('met le vrai entraîneur en poste les premières saisons, puis génère ses successeurs', () => {
    expect(clubCoach('eu.asvel', '2026-27')).toEqual({ personId: 'p.tony-parker' });
    const later = clubCoach('eu.asvel', '2035-36');
    expect(later && 'firstName' in later).toBe(true);
    expect(clubCoach('eu.real-madrid', '2026-27')).toBeUndefined();
  });
});
