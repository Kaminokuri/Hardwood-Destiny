/**
 * Simulation d'équilibre : joue des milliers de carrières avec deux profils de joueur (au hasard,
 * et un « bon joueur » qui fait de bons choix), mesure la fréquence de chaque grand jalon et la
 * compare aux cibles de packages/data/balance/balance.json.
 *
 * Lancer : pnpm balance (BALANCE_N=3000 pnpm balance pour plus de précision ;
 * BALANCE_NATION=FR pnpm balance pour le parcours français).
 */
import { balance, careerEpilogue, type GameState } from '@hd/engine';
import { play } from './players';
import { it } from 'vitest';

const N = Number(process.env.BALANCE_N ?? 1500);
const NATION = process.env.BALANCE_NATION ?? 'US';
const run = (seed: string, smart: boolean) => play(seed, smart, NATION);

const nba = (c: GameState) => c.career.seasons.filter((s) => s.phase === 'nba');
const award = (c: GameState, a: string) => nba(c).some((s) => s.awards?.includes(a));
const senior = (c: GameState) =>
  (c.international?.tournaments ?? []).filter(
    (t) => t.id === 'world_cup' || t.id === 'olympics' || t.id === 'eurobasket',
  );
const euroPro = (c: GameState) =>
  c.career.seasons.filter((s) => s.phase === 'euro_pro' && s.rank !== undefined);
const youthTeam = (c: GameState) =>
  (c.international?.tournaments ?? []).some((t) => /^u\d/.test(t.id));

/** Les jalons mesurés (mêmes clés que les cibles du fichier de réglages). */
export const MILESTONES: Record<string, (c: GameState) => boolean> = {
  five_star: (c) => c.recruiting.stars >= 5,
  power_college: (c) => c.college?.tier === 'power' || c.recruiting.committed === 'power',
  drafted: (c) => !!c.pro.draft,
  first_round: (c) => c.pro.draft?.round === 1,
  lottery: (c) => (c.pro.draft?.pick ?? 99) <= 14,
  first_pick: (c) => c.pro.draft?.pick === 1,
  nba: (c) => nba(c).length > 0,
  nba_starter: (c) => nba(c).some((s) => s.role === 'starter' || s.role === 'star'),
  nba_star: (c) => nba(c).some((s) => s.role === 'star'),
  all_star: (c) => award(c, 'all_star'),
  all_nba: (c) => award(c, 'all_nba'),
  roy: (c) => award(c, 'roy'),
  dpoy: (c) => award(c, 'dpoy'),
  mvp: (c) => award(c, 'mvp'),
  nba_title: (c) => award(c, 'champion'),
  hall_of_fame: (c) => careerEpilogue(c).legacy === 'hall_of_fame',
  youth_team: (c) =>
    (c.international?.tournaments ?? []).some(
      (t) => t.id === 'u17_world_cup' || t.id === 'u19_world_cup',
    ),
  senior_starter: (c) => senior(c).some((t) => t.role === 'starter' || t.role === 'star'),
  senior_gold: (c) => senior(c).some((t) => t.medal === 'gold'),
};

/** Jalons du parcours français (cibles « fr_… »). */
export const FR_MILESTONES: Record<string, (c: GameState) => boolean> = {
  fr_academy: (c) => c.flags.includes('joined_academy') || c.flags.includes('joined_insep'),
  fr_insep: (c) => c.flags.includes('joined_insep'),
  fr_first_pro: (c) => euroPro(c).some((s) => s.league !== 'fr.nm1') || nba(c).length > 0,
  fr_betclic: (c) => euroPro(c).some((s) => s.league === 'fr.betclic'),
  fr_betclic_starter: (c) =>
    euroPro(c).some(
      (s) => s.league === 'fr.betclic' && (s.role === 'starter' || s.role === 'star'),
    ),
  fr_euroleague: (c) => euroPro(c).some((s) => s.cup?.id === 'euroleague'),
  fr_french_title: (c) => euroPro(c).some((s) => s.league === 'fr.betclic' && s.playoffs.champion),
  fr_euro_mvp: (c) => euroPro(c).some((s) => s.awards?.includes('euro_mvp')),
  fr_euroleague_title: (c) => euroPro(c).some((s) => s.awards?.includes('euroleague_champion')),
  fr_drafted: (c) => !!c.pro.draft,
  fr_nba: (c) => nba(c).length > 0,
  fr_all_star: (c) => award(c, 'all_star'),
  fr_youth_team: youthTeam,
  fr_senior_starter: (c) => senior(c).some((t) => t.role === 'starter' || t.role === 'star'),
  fr_senior_medal: (c) => senior(c).some((t) => !!t.medal),
  fr_olympic_gold: (c) =>
    (c.international?.tournaments ?? []).some((t) => t.id === 'olympics' && t.medal === 'gold'),
};

it(`équilibre : ${N} carrières par profil`, () => {
  const random = Array.from({ length: N }, (_, i) => run(`R${i}`, false));
  const good = Array.from({ length: N }, (_, i) => run(`R${i}`, true));
  const share = (list: GameState[], test: (c: GameState) => boolean) =>
    (list.filter(test).length / list.length) * 100;
  const rows: string[] = [];
  const milestones = NATION === 'FR' ? FR_MILESTONES : MILESTONES;
  for (const [key, test] of Object.entries(milestones)) {
    const r = share(random, test);
    const g = share(good, test);
    const target = balance.targets?.[key];
    if (!target || typeof target === 'string') {
      rows.push(`| ${key} | ${r.toFixed(1)} % | ${g.toFixed(1)} % |`);
      continue;
    }
    const ok = (value: number, goal: number) =>
      Math.abs(value - goal) <= Math.max(1.5, goal * 0.3) ? '✓' : value < goal ? '↑' : '↓';
    rows.push(
      `| ${target.libelle} | ${r.toFixed(1)} % (${target.hasard}) ${ok(r, target.hasard)} | ${g.toFixed(1)} % (${target.bonJoueur}) ${ok(g, target.bonJoueur)} |`,
    );
  }
  console.log(
    ['', '| Jalon | Hasard (cible) | Bon joueur (cible) |', '|---|---|---|', ...rows, ''].join(
      '\n',
    ),
  );
});
