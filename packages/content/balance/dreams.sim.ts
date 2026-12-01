/**
 * Rêves de gosse (2.4) : fréquence de chaque rêve candidat sur des carrières simulées, par nation et
 * par profil (au hasard, « bon joueur »), pour fixer les mises. Lancer :
 * BALANCE_FILE=packages/content/balance/dreams.sim.ts pnpm balance
 */
import { careerEpilogue, careerHonours, type GameState } from '@hd/engine';
import { it } from 'vitest';
import { play } from './players';

const N = Number(process.env.BALANCE_N ?? 400);
const NATIONS = (process.env.BALANCE_NATIONS ?? 'US,FR').split(',');

const has = (c: GameState, test: (id: string) => boolean) =>
  careerHonours(c).some((h) => test(h.id));
const tournaments = (c: GameState) => c.international?.tournaments ?? [];
const senior = (c: GameState) => tournaments(c).filter((t) => !/^u\d/.test(t.id));

/** Rêves candidats : vrai si le rêve est accompli à la fin de la carrière. */
const DREAMS: Record<string, (c: GameState) => boolean> = {
  nba: (c) => c.career.seasons.some((s) => s.phase === 'nba'),
  family_5m: (c) => careerEpilogue(c).earned >= 5_000_000,
  family_10m: (c) => careerEpilogue(c).earned >= 10_000_000,
  family_20m: (c) => careerEpilogue(c).earned >= 20_000_000,
  family_40m: (c) => careerEpilogue(c).earned >= 40_000_000,
  family_80m: (c) => careerEpilogue(c).earned >= 80_000_000,
  national_team: (c) =>
    senior(c).some((t) => ['world_cup', 'olympics', 'eurobasket', 'americup'].includes(t.id)),
  national_medal: (c) => senior(c).some((t) => !!t.medal),
  olympic_medal: (c) => senior(c).some((t) => t.id === 'olympics' && !!t.medal),
  euroleague: (c) => has(c, (id) => id === 'euroleague_champion'),
  fr_champion: (c) => has(c, (id) => id === 'league_title:fr.betclic'),
  all_star: (c) => has(c, (id) => id === 'all_star'),
  mvp: (c) => has(c, (id) => id === 'mvp'),
  nba_ring: (c) => has(c, (id) => id === 'nba_champion'),
};

it('mesure la fréquence des rêves de gosse', () => {
  const rows: string[] = [];
  for (const nation of NATIONS) {
    for (const smart of [false, true]) {
      const hits: Record<string, number> = Object.fromEntries(
        Object.keys(DREAMS).map((k) => [k, 0]),
      );
      for (let i = 0; i < N; i++) {
        const career = play(`DREAM-${nation}-${smart ? 'S' : 'R'}-${i}`, smart, nation);
        for (const [k, test] of Object.entries(DREAMS)) if (test(career)) hits[k]! += 1;
      }
      const label = `${nation} ${smart ? 'bon joueur' : 'au hasard'}`;
      rows.push(
        `${label}: ${Object.entries(hits)
          .map(([k, v]) => `${k}=${((100 * v) / N).toFixed(1)}%`)
          .join(' ')}`,
      );
    }
  }
  console.log(`\nRêves de gosse (${N} carrières par ligne)\n${rows.join('\n')}`);
});
