import { describe, expect, it } from 'vitest';
import {
  CHALLENGE_TIERS,
  challengeStars,
  dailyChallenge,
  emptyProfile,
  newGame,
  recordCareer,
} from '../../src';

describe('Défi du jour', () => {
  it('donne le même défi à tout le monde un jour donné, et un autre le lendemain', () => {
    const a = dailyChallenge('2026-10-03');
    expect(dailyChallenge('2026-10-03')).toEqual(a);
    const days = ['2026-10-04', '2026-10-05', '2026-10-06', '2026-10-07'].map(dailyChallenge);
    expect(
      days.some((d) => d.seed !== a.seed && JSON.stringify(d.setup) !== JSON.stringify(a.setup)),
    ).toBe(true);
    expect(a.tiers).toEqual(CHALLENGE_TIERS[a.challenge.objective]);
  });

  it('compte les étoiles selon les paliers', () => {
    const [one, two, three] = CHALLENGE_TIERS.career_points;
    expect(challengeStars('career_points', one - 1)).toBe(0);
    expect(challengeStars('career_points', one)).toBe(1);
    expect(challengeStars('career_points', two)).toBe(2);
    expect(challengeStars('career_points', three)).toBe(3);
  });

  it('enregistre un seul résultat par jour, à part des carrières et des badges', () => {
    const daily = dailyChallenge('2026-10-03');
    const state = newGame({
      setup: daily.setup,
      seed: daily.seed,
      gameVersion: 'test',
      now: '2026-10-03T08:00:00.000Z',
      challenge: daily.challenge,
    });
    state.phase = 'retired';
    state.pro.exit = { season: '2030-31', age: 18, kind: 'retired', reason: 'choice' };
    const profile = recordCareer(emptyProfile(), state, '2026-10-03');
    expect(profile.daily['2026-10-03']).toBeDefined();
    expect(profile.careers).toHaveLength(0);
    expect(Object.keys(profile.badges)).toHaveLength(0);
    expect(recordCareer(profile, state, '2026-10-03')).toBe(profile);
  });
});
