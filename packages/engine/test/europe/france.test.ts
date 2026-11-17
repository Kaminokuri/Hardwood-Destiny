import { describe, expect, it } from 'vitest';
import {
  Rng,
  advanceWorld,
  convert,
  currencyOf,
  frenchGrade,
  hostNation,
  initWorld,
  isAmateurClub,
  leagueOf,
  newGame,
  rollIdentity,
  usesFrenchGrades,
  type GameState,
} from '../../src';
import { endOfYear } from '../../src/career/transitions';
import { record, switchCurrency } from '../../src/player/finances';
import { startSeason } from '../../src/season/season';
import { frGameOptions, gameOptions } from '../fixtures';

const frGame = (seed = 'FR-SEED'): GameState => newGame({ ...frGameOptions, seed });

describe('création d’un joueur français', () => {
  it('commence dans la filière française, au club de sa ville, en euros', () => {
    const s = frGame();
    expect(s.phase).toBe('fr_youth');
    expect(s.europe).toMatchObject({
      track: 'amateur',
      clubId: 'am.idf.saint-denis',
      level: 'u15',
    });
    expect(currencyOf(s.finances)).toBe('EUR');
    expect(s.world?.leagues['fr.betclic']).toHaveLength(16);
  });

  it('tire des lieux de naissance français pondérés par la population', () => {
    const regions = new Map<string, number>();
    for (let i = 0; i < 400; i++) {
      const { birthPlace } = rollIdentity('FR', `naissance-${i}`);
      regions.set(birthPlace.region, (regions.get(birthPlace.region) ?? 0) + 1);
    }
    // L'Île-de-France est la région la plus peuplée ; la Corse, l'une des moins peuplées.
    const idf = regions.get('IDF') ?? 0;
    expect(idf).toBeGreaterThan(40);
    expect(idf).toBeGreaterThan(regions.get('COR') ?? 0);
  });

  it('ne touche pas au parcours américain', () => {
    const us = newGame(gameOptions);
    expect(us.phase).toBe('high_school');
    expect(us.europe).toBeUndefined();
    expect(us.world).toBeUndefined();
    expect(currencyOf(us.finances)).toBe('USD');
  });
});

describe('saisons de jeunes en France', () => {
  it('joue contre les clubs des villes de sa région, en 40 minutes', () => {
    const s = frGame();
    const season = startSeason(s, Rng.fromSeed('saison'), 22);
    expect(season.league).toBe('fr.u15');
    expect(season.schedule).toHaveLength(22);
    for (const game of season.schedule) {
      expect(isAmateurClub(game.opponentId)).toBe(true);
      expect(game.opponentId.startsWith('am.idf.')).toBe(true);
      expect(game.opponentId).not.toBe('am.idf.saint-denis');
    }
  });

  it('affronte les centres de formation en U18 Élite', () => {
    const s = frGame();
    s.europe = { ...s.europe!, track: 'academy', clubId: 'eu.cholet', level: 'u18_elite' };
    const season = startSeason(s, Rng.fromSeed('elite'), 22);
    expect(season.league).toBe('fr.u18_elite');
    expect(season.schedule.every((g) => g.opponentId.startsWith('eu.'))).toBe(true);
    expect(season.schedule.some((g) => g.opponentId === 'eu.cholet')).toBe(false);
  });

  it('passe de catégorie en catégorie, puis entre dans la carrière européenne', () => {
    const s = frGame();
    const rng = Rng.fromSeed('années');
    const years: string[] = [];
    for (let i = 0; i < 4; i++) {
      years.push(`${s.phase}:${s.europe!.level}`);
      endOfYear(s, rng);
    }
    expect(years).toEqual(['fr_youth:u15', 'fr_youth:u18', 'fr_youth:u18', 'fr_youth:u18']);
    expect(s.phase).toBe('euro_pro');
    expect(s.europe!.level).toBe('nm2');
    expect(s.world!.season).toBe(s.clock.season);
  });

  it('fait jouer un joueur de l’INSEP en NM1 avec le Pôle France', () => {
    const s = frGame();
    s.europe!.track = 'insep';
    endOfYear(s, Rng.fromSeed('insep'));
    expect(s.europe).toMatchObject({ clubId: 'eu.cfbb', level: 'pro' });
    const season = startSeason(s, Rng.fromSeed('nm1'), 30);
    expect(season.league).toBe('fr.nm1');
  });
});

describe('monde des ligues européennes', () => {
  it('fait monter et descendre deux clubs entre chaque division, sans jamais promouvoir l’INSEP', () => {
    let world = initWorld('2026-27');
    const rng = Rng.fromSeed('monde');
    const sizes = Object.fromEntries(
      ['fr.betclic', 'fr.elite2', 'fr.nm1'].map((l) => [l, world.leagues[l]!.length]),
    );
    for (let year = 0; year < 20; year++) {
      const before = new Set(world.leagues['fr.betclic']);
      world = advanceWorld(
        world,
        `${2027 + year}-${String((28 + year) % 100).padStart(2, '0')}`,
        rng,
      );
      const promoted = world.leagues['fr.betclic']!.filter((id) => !before.has(id));
      expect(promoted).toHaveLength(2);
      for (const league of Object.keys(sizes)) {
        expect(world.leagues[league]!.length, league).toBe(sizes[league]);
      }
      expect(leagueOf(world, 'eu.cfbb')).toBe('fr.nm1');
      for (const rating of Object.values(world.ratings)) {
        expect(rating).toBeGreaterThanOrEqual(40);
        expect(rating).toBeLessThanOrEqual(78);
      }
      const frenchInEuroleague = world.leagues['fr.betclic']!.filter(
        (id) => world.cups[id] === 'euroleague',
      );
      expect(frenchInEuroleague.length).toBeLessThanOrEqual(2);
    }
  });

  it('est déterministe et tient compte du vrai bilan du club du joueur', () => {
    const a = advanceWorld(initWorld('2026-27'), '2027-28', Rng.fromSeed('x'));
    const b = advanceWorld(initWorld('2026-27'), '2027-28', Rng.fromSeed('x'));
    expect(a).toEqual(b);
    const champion = advanceWorld(initWorld('2026-27'), '2027-28', Rng.fromSeed('x'), {
      clubId: 'eu.boulazac',
      winPct: 1,
    });
    expect(champion.standings!['fr.betclic']![0]).toBe('eu.boulazac');
  });
});

describe('monnaies', () => {
  it('convertit l’argent au changement de continent et compte les gains en dollars', () => {
    const s = frGame();
    s.finances.cash = 10_000;
    record(s.finances, 1, 'salary', 1_000);
    expect(s.finances.earned).toBe(convert(1_000, 'EUR', 'USD'));
    switchCurrency(s.finances, 'USD');
    expect(currencyOf(s.finances)).toBe('USD');
    expect(s.finances.cash).toBe(convert(11_000, 'EUR', 'USD'));
  });

  it('utilise les données américaines pour un joueur au lycée ou à l’université aux États-Unis', () => {
    const s = frGame();
    expect(hostNation(s)).toBe('FR');
    s.phase = 'high_school';
    expect(hostNation(s)).toBe('US');
  });
});

describe('moyenne scolaire sur 20', () => {
  it('s’affiche sur 20 pour un joueur scolarisé en France, en GPA aux États-Unis', () => {
    const fr = newGame(frGameOptions);
    expect(usesFrenchGrades(fr)).toBe(true);
    expect(usesFrenchGrades(newGame(gameOptions))).toBe(false);
    // Un Français parti en prep school américaine retrouve le GPA.
    fr.phase = 'high_school';
    expect(usesFrenchGrades(fr)).toBe(false);
  });

  it('convertit le GPA en note sur 20, bornée', () => {
    expect(frenchGrade(4)).toBe(20);
    expect(frenchGrade(2)).toBe(11);
    expect(frenchGrade(0)).toBe(2);
    expect(frenchGrade(3.2)).toBeGreaterThan(frenchGrade(3.1));
  });
});
