import { describe, expect, it } from 'vitest';
import {
  BADGES,
  PLATINUM,
  careerHonours,
  careerScore,
  earnedBadges,
  emptyProfile,
  newGame,
  profileStats,
  recordCareer,
  type GameState,
} from '../src';
import { gameOptions } from './fixtures';

const line = {
  games: 80,
  min: 2800,
  pts: 2400,
  fgm: 900,
  fga: 1800,
  tpm: 150,
  tpa: 400,
  ftm: 450,
  fta: 520,
  reb: 500,
  ast: 400,
  stl: 90,
  blk: 40,
  tov: 200,
};

/** Une légende retraitée : titre d'État, draft au 2e choix, MVP et titre NBA. */
function legend(seed = 'LEG'): GameState {
  const s = newGame({ ...gameOptions, seed });
  s.phase = 'retired';
  s.recruiting.stars = 5;
  s.pro.draft = { season: '2030-31', round: 1, pick: 2, teamId: 'nba.bos' };
  s.pro.exit = { season: '2045-46', age: 36, kind: 'retired', reason: 'choice' };
  s.career.seasons.push({
    season: '2029-30',
    schoolYear: 'senior',
    phase: 'high_school',
    level: 'varsity',
    role: 'star',
    wins: 22,
    losses: 3,
    totals: { ...line, games: 25 },
    playoffs: { qualified: true, roundReached: 4, champion: true },
  });
  for (let i = 0; i < 12; i++) {
    s.career.seasons.push({
      season: `${2031 + i}-${String((32 + i) % 100).padStart(2, '0')}`,
      schoolYear: 'pro',
      phase: 'nba',
      teamId: 'nba.bos',
      level: 'varsity',
      role: 'star',
      wins: 55,
      losses: 27,
      totals: line,
      awards: i === 3 ? ['all_star', 'mvp', 'all_nba', 'champion'] : ['all_star'],
      playoffs: { qualified: true, roundReached: 4, champion: i === 3 },
    });
  }
  return s;
}

describe('palmarès et points de carrière', () => {
  it('rassemble titres, distinctions et jalons', () => {
    const ids = careerHonours(legend()).map((h) => h.id);
    expect(ids).toEqual(
      expect.arrayContaining(['state_champion', 'nba_champion', 'mvp', 'drafted', 'nba_debut']),
    );
  });

  it('donne beaucoup de points à une légende', () => {
    const { total, lines } = careerScore(legend());
    expect(total).toBeGreaterThan(150);
    expect(lines.find((l) => l.id === 'award_mvp')?.points).toBe(20);
  });
});

describe('badges et profil global', () => {
  it('débloque les badges correspondants', () => {
    const badges = earnedBadges(legend());
    expect(badges).toEqual(
      expect.arrayContaining([
        'five_star',
        'mvp',
        'nba_champion',
        'state_champion',
        'one_team',
        'all_star_10',
      ]),
    );
    expect(badges).not.toContain('dynasty');
  });

  it('enregistre une carrière une seule fois, avec le joueur qui a débloqué chaque badge', () => {
    const state = legend();
    const once = recordCareer(emptyProfile(), state, '2026-10-02');
    expect(recordCareer(once, state, '2026-10-03')).toBe(once);
    expect(profileStats(once).careers).toBe(1);
    expect(once.badges.mvp).toMatchObject({
      firstName: state.player.identity.firstName,
      years: '2029-2045',
    });
    expect(once.careers[0]!.newBadges).toContain('mvp');
    const twice = recordCareer(once, legend('LEG2'), '2026-10-04');
    expect(twice.careers[1]!.newBadges).not.toContain('mvp');
  });

  it('ignore une carrière en cours et accorde le Platine quand tout est obtenu', () => {
    const ongoing = newGame(gameOptions);
    expect(recordCareer(emptyProfile(), ongoing, '2026-10-02').careers).toHaveLength(0);
    const profile = emptyProfile();
    for (const b of BADGES.filter((b) => b.id !== 'mvp')) {
      profile.badges[b.id] = {
        careerId: 'x',
        firstName: 'A',
        lastName: 'B',
        position: 'PG',
        nationality: 'US',
        years: '2026-2040',
        unlockedAt: '2026-10-01',
      };
    }
    const result = recordCareer(profile, legend(), '2026-10-02');
    expect(result.badges[PLATINUM]).toBeDefined();
  });
});
