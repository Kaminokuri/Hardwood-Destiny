import { describe, expect, it } from 'vitest';
import {
  QUEST_REWARDS,
  buyItem,
  dailyChallenge,
  dailyQuests,
  emptyProfile,
  evaluateQuests,
  newGame,
  priceOf,
  rerollQuest,
  togglePerk,
  touchStreak,
  weekKey,
  type Profile,
} from '../../src';
import { gameOptions } from '../fixtures';

const rich = (): Profile => ({ ...emptyProfile(), tokens: 5000 });

describe('quêtes du jour et de la semaine', () => {
  it('donne les mêmes quêtes à tout le monde, une par niveau, et les change le lendemain', () => {
    const today = dailyQuests('2026-10-03');
    expect(dailyQuests('2026-10-03')).toEqual(today);
    expect(today.map((q) => q.tier)).toEqual(['easy', 'medium', 'hard']);
    const days = ['2026-10-04', '2026-10-05', '2026-10-06'].map((d) =>
      dailyQuests(d)
        .map((q) => q.id)
        .join(),
    );
    expect(days.some((d) => d !== today.map((q) => q.id).join())).toBe(true);
  });

  it('calcule la semaine ISO', () => {
    expect(weekKey('2026-10-03')).toBe('2026-W40');
    expect(weekKey('2027-01-01')).toBe('2026-W53');
  });

  it('valide les quêtes réussies une seule fois par carrière, et verse les jetons', () => {
    const state = newGame(gameOptions);
    state.phase = 'retired';
    state.pro.exit = { season: '2030-31', age: 18, kind: 'retired', reason: 'choice' };
    state.recruiting.stars = 5;
    const profile = evaluateQuests(emptyProfile(), state, '2026-10-03');
    const quests = dailyQuests('2026-10-03');
    const expected = quests
      .filter((q) => q.test(state))
      .reduce((sum, q) => sum + QUEST_REWARDS[q.tier], 0);
    expect(profile.tokens).toBeGreaterThanOrEqual(expected);
    expect(evaluateQuests(profile, state, '2026-10-03')).toBe(profile);
  });

  it('re-tire une quête contre des jetons', () => {
    const before = dailyQuests('2026-10-03')[0]!;
    const profile = rerollQuest(rich(), '2026-10-03', 0);
    expect(profile.tokens).toBe(5000 - 50);
    expect(dailyQuests('2026-10-03', profile.quests['2026-10-03']!.rerolls)[0]!.id).not.toBe(
      before.id,
    );
  });
});

describe('série de jours joués', () => {
  it('compte les jours consécutifs, pardonne un jour manqué avec un joker, récompense les paliers', () => {
    let p = emptyProfile();
    for (const day of ['2026-10-01', '2026-10-02', '2026-10-03']) p = touchStreak(p, day).profile;
    expect(p.streak.current).toBe(3);
    expect(p.tokens).toBe(10);
    expect(touchStreak(p, '2026-10-03').profile).toBe(p);
    p = { ...p, streak: { ...p.streak, jokers: 1 } };
    p = touchStreak(p, '2026-10-05').profile;
    expect(p.streak.current).toBe(4);
    expect(p.streak.jokers).toBe(0);
    p = touchStreak(p, '2026-10-09').profile;
    expect(p.streak.current).toBe(1);
    expect(p.streak.best).toBe(4);
  });
});

describe('boutique', () => {
  it('achète, équipe deux avantages au plus, et refuse sans jetons', () => {
    let p = rich();
    for (const perk of ['scouted', 'workhorse', 'hidden_gem'] as const) p = buyItem(p, perk);
    expect(p.tokens).toBe(5000 - priceOf('scouted') - priceOf('workhorse') - priceOf('hidden_gem'));
    p = togglePerk(togglePerk(togglePerk(p, 'scouted'), 'workhorse'), 'hidden_gem');
    expect(p.equippedPerks).toEqual(['scouted', 'workhorse']);
    expect(buyItem(emptyProfile(), 'scouted').owned).toEqual([]);
  });

  it('applique les avantages à une carrière libre, jamais au Défi du jour', () => {
    const base = newGame(gameOptions);
    const boosted = newGame({ ...gameOptions, perks: ['workhorse', 'scouted'] });
    expect(boosted.player.attributes.workEthic).toBeGreaterThan(base.player.attributes.workEthic);
    expect(boosted.status.reputation).toBeGreaterThan(base.status.reputation);
    const daily = dailyChallenge('2026-10-03');
    const challenge = newGame({
      setup: daily.setup,
      seed: daily.seed,
      gameVersion: 'test',
      now: '2026-10-03T00:00:00.000Z',
      challenge: daily.challenge,
      perks: ['workhorse'],
    });
    const fair = newGame({
      setup: daily.setup,
      seed: daily.seed,
      gameVersion: 'test',
      now: '2026-10-03T00:00:00.000Z',
      challenge: daily.challenge,
    });
    expect(challenge.player.attributes).toEqual(fair.player.attributes);
  });
});
