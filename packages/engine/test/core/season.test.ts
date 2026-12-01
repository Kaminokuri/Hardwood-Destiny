import { describe, expect, it } from 'vitest';
import {
  ContentPackSchema,
  acknowledgeOutcome,
  choose,
  getTurnView,
  newGame,
  prepareTurn,
  type GameState,
} from '../../src';
import { gameOptions } from '../fixtures';

const content = ContentPackSchema.parse({
  calendar: {
    phase: 'high_school',
    years: ['freshman', 'sophomore'],
    season: [
      { stage: 'preseason', turns: 1, from: '11-01', to: '11-30' },
      { stage: 'regular_season', turns: 3, from: '12-01', to: '02-20', games: 10 },
      { stage: 'postseason', turns: 1, from: '02-25', to: '03-20' },
      { stage: 'summer', turns: 1, from: '06-15', to: '08-15' },
    ],
  },
  events: [
    {
      id: 'x.any',
      phase: 'high_school',
      scene: { location: 'hs_gym' },
      options: [
        { id: 'a', effects: [] },
        { id: 'b', effects: [{ gameResult: 'win' }, { gameStat: 'pts', delta: 2 }] },
      ],
    },
  ],
});

const play = (s: GameState, option = 'a') => acknowledgeOutcome(choose(s, content, option));

function playTurns(n: number, option = 'a'): GameState {
  let s = prepareTurn(newGame(gameOptions), content);
  for (let i = 0; i < n; i++) s = play(s, option);
  return s;
}

describe('saison', () => {
  it('date chaque tour selon le calendrier', () => {
    const s = prepareTurn(newGame(gameOptions), content);
    expect(s.clock.date).toBe('2026-11-01');
    expect(playTurns(1).clock.date).toBe('2026-12-01');
  });

  it('crée l’équipe au début de la saison régulière et répartit les matchs', () => {
    const afterFirstWeek = choose(playTurns(1), content, 'a');
    expect(afterFirstWeek.season?.level).toBe('jv'); // pas d'essais réussis
    expect(afterFirstWeek.lastOutcome?.games).toHaveLength(4); // 10 matchs sur 3 tours : 4, 3, 3
    const season = playTurns(4).season!;
    expect(season.games.filter((g) => !g.playoffRound)).toHaveLength(10);
  });

  it('impose le résultat du match phare lors d’un moment décisif', () => {
    for (let s = 0; s < 20; s++) {
      const state = prepareTurn(newGame({ ...gameOptions, seed: `F${s}` }), content);
      const week = choose(play(state), content, 'b').lastOutcome!.games!;
      const featured = week[week.length - 1]!;
      expect(featured.featured).toBe(true);
      expect(featured.win).toBe(true);
      expect(featured.teamPts).toBeGreaterThan(featured.oppPts);
    }
  });

  it('qualifie ou non pour les playoffs, puis enregistre le bilan', () => {
    const afterRegular = playTurns(4);
    const qualified = afterRegular.flags.includes('playoffs_qualified');
    expect(qualified || afterRegular.flags.includes('playoffs_missed')).toBe(true);
    const outcome = choose(afterRegular, content, 'a').lastOutcome!;
    expect(outcome.seasonSummary?.schoolYear).toBe('freshman');
    expect(outcome.seasonSummary?.playoffs.qualified).toBe(qualified);
    expect(outcome.seasonSummary!.wins + outcome.seasonSummary!.losses).toBe(10);
    if (!qualified) expect(outcome.games ?? []).toHaveLength(0);
  });

  it('passe à la saison suivante après l’été', () => {
    const s = playTurns(6);
    expect(s.clock.season).toBe('2027-28');
    expect(s.season).toBeUndefined();
    expect(s.career.seasons).toHaveLength(1);
    expect(s.flags.some((f) => f.startsWith('playoffs_'))).toBe(false);
  });

  it('fait grandir et progresser le joueur au fil de la saison', () => {
    const start = prepareTurn(newGame(gameOptions), content);
    const end = playTurns(6);
    expect(end.player.body.heightCm).toBeGreaterThanOrEqual(start.player.body.heightCm);
    const sum = (s: GameState) => Object.values(s.player.attributes).reduce((a, b) => a + b, 0);
    expect(sum(end)).toBeGreaterThan(sum(start));
  });

  it('va jusqu’au bout du contenu', () => {
    const s = playTurns(12);
    expect(getTurnView(s, content).kind).toBe('end_of_content');
    expect(s.career.seasons).toHaveLength(2);
  });
});

describe('dates des saisons', () => {
  it('place l’été à la fin de la saison, et la présaison à son début', async () => {
    const { turnDate } = await import('../../src');
    const step = (from: string, to: string) => ({
      stage: 'summer' as const,
      turns: 2,
      from,
      to,
      phase: 'nba' as const,
      schoolYear: 'pro' as const,
      yearIndex: 0,
    });
    expect(turnDate('2030-31', step('07-20', '08-15'), 0)).toBe('2031-07-20');
    expect(turnDate('2030-31', step('07-20', '08-15'), 1)).toBe('2031-08-02');
    expect(turnDate('2030-31', step('08-20', '11-25'), 0)).toBe('2030-08-20');
    expect(turnDate('2030-31', step('10-01', '10-20'), 0)).toBe('2030-10-01');
  });
});
