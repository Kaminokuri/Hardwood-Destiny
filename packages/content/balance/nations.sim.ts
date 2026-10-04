/**
 * Comparaison des nations : mêmes grands jalons pour un joueur français et un joueur américain,
 * deux profils (au hasard, « bon joueur »). Lancer :
 * BALANCE_FILE=packages/content/balance/nations.sim.ts pnpm balance
 */
import { ageOn, careerEpilogue, careerHonours, earnedBadges, type GameState } from '@hd/engine';
import { it } from 'vitest';
import { play } from './players';

const N = Number(process.env.BALANCE_N ?? 1000);

const nba = (c: GameState) => c.career.seasons.filter((s) => s.phase === 'nba');
const euroPro = (c: GameState) =>
  c.career.seasons.filter((s) => s.phase === 'euro_pro' && s.rank !== undefined);
const topEuro = (c: GameState) =>
  euroPro(c).filter((s) => s.league !== 'fr.elite2' && s.league !== 'fr.nm1');
const starter = (s: { role: string }) => s.role === 'starter' || s.role === 'star';
const tournaments = (c: GameState) => c.international?.tournaments ?? [];
const senior = (c: GameState) => tournaments(c).filter((t) => !/^u\d/.test(t.id));

/** Âge au début d'une saison (« 2031-32 »). */
const ageIn = (c: GameState, season: string) =>
  ageOn(c.player.identity.birthDate, `${season.slice(0, 4)}-09-01`);
const proSeason = (s: GameState['career']['seasons'][number]) =>
  s.phase === 'nba' ||
  s.phase === 'g_league' ||
  (s.phase === 'euro_pro' && s.rank !== undefined && s.league !== 'fr.nm1');
const bigRole = (s: GameState['career']['seasons'][number]) =>
  starter(s) &&
  (s.phase === 'nba' ||
    (s.phase === 'euro_pro' &&
      s.rank !== undefined &&
      s.league !== 'fr.elite2' &&
      s.league !== 'fr.nm1'));

/** Les grands jalons, communs aux deux nations. */
const MILESTONES: [string, (c: GameState) => boolean][] = [
  [
    'Contrat pro avant 21 ans',
    (c) => c.career.seasons.some((s) => proSeason(s) && ageIn(c, s.season) <= 20),
  ],
  [
    'Titulaire au plus haut niveau (NBA, ÉLITE, grand club) avant 24 ans',
    (c) => c.career.seasons.some((s) => bigRole(s) && ageIn(c, s.season) <= 23),
  ],
  [
    'Contrat pro (NBA, G League, ÉLITE 2 ou mieux)',
    (c) =>
      nba(c).length > 0 ||
      c.career.seasons.some((s) => s.phase === 'g_league') ||
      euroPro(c).some((s) => s.league !== 'fr.nm1'),
  ],
  ['Titulaire en Europe (Betclic ÉLITE ou grand club étranger)', (c) => topEuro(c).some(starter)],
  ['Titulaire en NBA', (c) => nba(c).some(starter)],
  [
    'Titre européen (championnat majeur ou coupe d’Europe)',
    (c) =>
      topEuro(c).some((s) => s.playoffs.champion) ||
      euroPro(c).some((s) => (s.awards ?? []).some((a) => a.endsWith('_champion'))),
  ],
  [
    'Titre pro, toutes ligues (NBA, Europe)',
    (c) =>
      nba(c).some((s) => s.playoffs.champion) ||
      topEuro(c).some((s) => s.playoffs.champion) ||
      euroPro(c).some((s) => (s.awards ?? []).some((a) => a.endsWith('_champion'))),
  ],
  ['Drafté', (c) => !!c.pro.draft],
  ['Joue en NBA', (c) => nba(c).length > 0],
  ['Vraie carrière NBA (5 saisons ou plus)', (c) => nba(c).length >= 5],
  ['All-Star NBA', (c) => nba(c).some((s) => s.awards?.includes('all_star'))],
  [
    'Distinction individuelle (All-Star, MVP, cinq majeur…)',
    (c) =>
      nba(c).some((s) => (s.awards ?? []).some((a) => a !== 'champion')) ||
      euroPro(c).some((s) => (s.awards ?? []).some((a) => !a.endsWith('_champion'))),
  ],
  ['Sélection nationale jeunes', (c) => tournaments(c).some((t) => /^u\d/.test(t.id))],
  ['Sélection nationale A (grand tournoi)', (c) => senior(c).length > 0],
  [
    'Titulaire en sélection A',
    (c) => senior(c).some((t) => t.role === 'starter' || t.role === 'star'),
  ],
  ['Médaille internationale A', (c) => senior(c).some((t) => !!t.medal)],
  [
    'Or international A (JO, Mondial, EuroBasket)',
    (c) => senior(c).some((t) => t.medal === 'gold'),
  ],
  [
    'Statut de légende (Hall of Fame, légende européenne)',
    (c) => ['hall_of_fame', 'euro_legend'].includes(careerEpilogue(c).legacy),
  ],
  [
    'Carrière marquante (All-Star, star européenne ou mieux)',
    (c) =>
      ['hall_of_fame', 'euro_legend', 'all_star', 'euro_star'].includes(careerEpilogue(c).legacy),
  ],
];

it(`nations : ${N} carrières par profil et par nation`, () => {
  const runs: Record<string, GameState[]> = {};
  for (const nation of ['FR', 'US']) {
    runs[`${nation}-hasard`] = Array.from({ length: N }, (_, i) => play(`N${i}`, false, nation));
    runs[`${nation}-bon`] = Array.from({ length: N }, (_, i) => play(`N${i}`, true, nation));
  }
  const pct = (list: GameState[], test: (c: GameState) => boolean) =>
    `${((list.filter(test).length / list.length) * 100).toFixed(1)} %`;
  const rows = MILESTONES.map(
    ([label, test]) =>
      `| ${label} | ${pct(runs['FR-hasard']!, test)} | ${pct(runs['FR-bon']!, test)} | ${pct(runs['US-hasard']!, test)} | ${pct(runs['US-bon']!, test)} |`,
  );
  // Badges : moyenne par carrière, et badges distincts sur une série de 24 carrières.
  const badges = (list: GameState[]) => {
    const per = list.map((c) => earnedBadges(c));
    const mean = per.reduce((s, b) => s + b.length, 0) / per.length;
    const distinct = new Set(per.slice(0, 24).flat()).size;
    return `${mean.toFixed(1)} / ${distinct}`;
  };
  // Moments forts : titres, distinctions et sélections du palmarès.
  const moments = (list: GameState[]) =>
    (
      list.reduce(
        (sum, c) => sum + careerHonours(c).filter((h) => h.category !== 'milestone').length,
        0,
      ) / list.length
    ).toFixed(1);
  rows.push(
    `| Moments forts par carrière (titres, distinctions, sélections) | ${moments(runs['FR-hasard']!)} | ${moments(runs['FR-bon']!)} | ${moments(runs['US-hasard']!)} | ${moments(runs['US-bon']!)} |`,
  );
  rows.push(
    `| Badges : moyenne par carrière / distincts sur 24 carrières | ${badges(runs['FR-hasard']!)} | ${badges(runs['FR-bon']!)} | ${badges(runs['US-hasard']!)} | ${badges(runs['US-bon']!)} |`,
  );
  console.log(
    [
      '',
      '| Jalon | FR hasard | FR bon joueur | US hasard | US bon joueur |',
      '|---|---|---|---|---|',
      ...rows,
      '',
    ].join('\n'),
  );
});
