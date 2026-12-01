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
  careerRank,
  deleteCareer,
  pinCareer,
  recordCareer,
  type GameState,
} from '../../src';
import { applyEffects } from '../../src/events/effects';
import { gameOptions } from '../fixtures';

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

describe('distinctions annexes et sélections nationales', () => {
  it('inscrit au palmarès les concours gagnés (effet « award »)', () => {
    const s = legend();
    delete s.season;
    applyEffects(s, [{ award: 'three_point_contest' }, { award: 'all_star_mvp' }]);
    const last = s.career.seasons.at(-1)!;
    expect(last.awards).toEqual(expect.arrayContaining(['three_point_contest', 'all_star_mvp']));
    const honours = careerHonours(s)
      .filter((h) => h.category === 'award')
      .map((h) => h.id);
    expect(honours).toEqual(expect.arrayContaining(['three_point_contest', 'all_star_mvp']));
    expect(careerScore(s).lines.find((l) => l.id === 'all_star_events')?.points).toBe(6);
  });

  it('retrouve dans l’historique les concours gagnés avant la 2.0.4', () => {
    const s = legend();
    // Deuxième week-end des étoiles : concours à 3 points gagné ; premier : dunks raté.
    s.log.push(
      { turn: 40, eventId: 'n.all_star_weekend', optionId: 'a', success: false },
      { turn: 52, eventId: 'n.all_star_weekend', optionId: 'b', success: true },
    );
    const contest = careerHonours(s).find((h) => h.id === 'three_point_contest');
    expect(contest?.season).toBe('2032-33');
    expect(careerHonours(s).some((h) => h.id === 'dunk_contest')).toBe(false);
  });

  it('range les médailles et sélections dans une section nationale', () => {
    const s = legend();
    s.international = {
      tournaments: [
        { id: 'u17_world_cup', year: 2029, medal: 'gold', games: [], role: 'star' },
        { id: 'world_cup', year: 2035, games: [], role: 'starter' },
      ],
    };
    const national = careerHonours(s).filter((h) => h.national);
    expect(national.map((h) => h.id)).toEqual(['u17_world_cup_gold', 'world_cup_selection']);
    expect(
      careerHonours(s)
        .filter((h) => !h.national)
        .some((h) => h.id.startsWith('u17')),
    ).toBe(false);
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

describe('vestiaire des légendes (2.9)', () => {
  it('enregistre la fiche détaillée, épingle, classe et efface une carrière', () => {
    const one = recordCareer(emptyProfile(), legend('LEG1'), '2026-10-02');
    const profile = recordCareer(one, legend('LEG2'), '2026-10-03');
    const [a, b] = profile.careers;
    expect(a!.sheet?.seasons.length).toBe(legend('LEG1').career.seasons.length);
    expect(a!.sheet?.earned).toBeGreaterThanOrEqual(0);
    expect(careerRank(profile, a!.id)).toBeGreaterThanOrEqual(1);

    const pinned = pinCareer(profile, b!.id, true);
    expect(pinned.careers.find((c) => c.id === b!.id)?.pinned).toBe(true);
    expect('pinned' in pinCareer(pinned, b!.id, false).careers[1]!).toBe(false);

    const left = deleteCareer(pinned, a!.id);
    expect(left.careers.map((c) => c.id)).toEqual([b!.id]);
    // Une carrière effacée n'est pas réenregistrée, même si sa sauvegarde est rechargée.
    expect(recordCareer(left, legend('LEG1'), '2026-10-05').careers).toHaveLength(1);
    // Les badges débloqués restent acquis.
    expect(Object.keys(left.badges)).toEqual(Object.keys(pinned.badges));
  });
});
