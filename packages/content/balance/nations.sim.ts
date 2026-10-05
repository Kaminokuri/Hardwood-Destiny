/**
 * Comparaison des nations : mêmes grands jalons pour un joueur français et un joueur américain,
 * deux profils (au hasard, « bon joueur »). Lancer :
 * BALANCE_FILE=packages/content/balance/nations.sim.ts pnpm balance
 */
import {
  ageOn,
  balance,
  careerEpilogue,
  careerHonours,
  earnedBadges,
  type GameState,
} from '@hd/engine';
import { it } from 'vitest';
import { play } from './players';

const N = Number(process.env.BALANCE_N ?? 1000);
const NATIONS = (process.env.BALANCE_NATIONS ?? 'FR,US').split(',');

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
const MILESTONES: [string, string, (c: GameState) => boolean][] = [
  [
    'pro_before_21',
    'Contrat pro avant 21 ans',
    (c) => c.career.seasons.some((s) => proSeason(s) && ageIn(c, s.season) <= 20),
  ],
  [
    'early_big_role',
    'Titulaire au plus haut niveau (NBA, ÉLITE, grand club) avant 24 ans',
    (c) => c.career.seasons.some((s) => bigRole(s) && ageIn(c, s.season) <= 23),
  ],
  [
    'pro_any',
    'Contrat pro (NBA, G League, ÉLITE 2 ou mieux)',
    (c) =>
      nba(c).length > 0 ||
      c.career.seasons.some((s) => s.phase === 'g_league') ||
      euroPro(c).some((s) => s.league !== 'fr.nm1'),
  ],
  [
    'euro_starter',
    'Titulaire en Europe (Betclic ÉLITE ou grand club étranger)',
    (c) => topEuro(c).some(starter),
  ],
  ['nba_starter', 'Titulaire en NBA', (c) => nba(c).some(starter)],
  [
    'euro_title',
    'Titre européen (championnat majeur ou coupe d’Europe)',
    (c) =>
      topEuro(c).some((s) => s.playoffs.champion) ||
      euroPro(c).some((s) => (s.awards ?? []).some((a) => a.endsWith('_champion'))),
  ],
  [
    'pro_title',
    'Titre pro, toutes ligues (NBA, Europe)',
    (c) =>
      nba(c).some((s) => s.playoffs.champion) ||
      topEuro(c).some((s) => s.playoffs.champion) ||
      euroPro(c).some((s) => (s.awards ?? []).some((a) => a.endsWith('_champion'))),
  ],
  ['loan_offered', 'Prêt proposé (jeune peu utilisé en ÉLITE)', (c) => !!c.story.seen['ep.loan']],
  ['loan', 'Prêté une saison (ÉLITE 2 ou NM1)', (c) => c.flags.includes('was_loaned')],
  [
    'final_four_mvp',
    'MVP du Final Four (coupe d’Europe)',
    (c) =>
      c.career.seasons.some((s) => (s.awards ?? []).some((a) => /_final(_four|s)_mvp$/.test(a))),
  ],
  [
    'euro_sponsor',
    'Contrat de sponsoring signé en Europe',
    (c) => c.sponsors.contracts.some((s) => s.currency === 'EUR'),
  ],
  ['drafted', 'Drafté', (c) => !!c.pro.draft],
  ['nba', 'Joue en NBA', (c) => nba(c).length > 0],
  ['nba_career', 'Vraie carrière NBA (5 saisons ou plus)', (c) => nba(c).length >= 5],
  ['all_star', 'All-Star NBA', (c) => nba(c).some((s) => s.awards?.includes('all_star'))],
  [
    'euro_all_star',
    'All-Star du championnat (Betclic ÉLITE)',
    (c) => euroPro(c).some((s) => s.awards?.includes('euro_all_star')),
  ],
  [
    'trophy_night',
    'Lauréat de la soirée des trophées (MVP, cinq majeur, jeune, défenseur)',
    (c) =>
      euroPro(c).some((s) =>
        (s.awards ?? []).some((a) =>
          ['euro_mvp', 'euro_all_league', 'euro_young', 'euro_dpoy'].includes(a),
        ),
      ),
  ],
  [
    'individual_award',
    'Distinction individuelle (All-Star, MVP, cinq majeur…)',
    (c) =>
      nba(c).some((s) => (s.awards ?? []).some((a) => a !== 'champion')) ||
      euroPro(c).some((s) => (s.awards ?? []).some((a) => !a.endsWith('_champion'))),
  ],
  [
    'youth_team',
    'Sélection nationale jeunes',
    (c) => tournaments(c).some((t) => /^u\d/.test(t.id)),
  ],
  ['senior_team', 'Sélection nationale A (grand tournoi)', (c) => senior(c).length > 0],
  [
    'senior_starter',
    'Titulaire en sélection A',
    (c) => senior(c).some((t) => t.role === 'starter' || t.role === 'star'),
  ],
  ['senior_medal', 'Médaille internationale A', (c) => senior(c).some((t) => !!t.medal)],
  [
    'senior_gold',
    'Or international A (JO, Mondial, EuroBasket)',
    (c) => senior(c).some((t) => t.medal === 'gold'),
  ],
  [
    'legend',
    'Statut de légende (Hall of Fame, légende européenne)',
    (c) => ['hall_of_fame', 'euro_legend'].includes(careerEpilogue(c).legacy),
  ],
  [
    'memorable',
    'Carrière marquante (All-Star, star européenne ou mieux)',
    (c) =>
      ['hall_of_fame', 'euro_legend', 'all_star', 'euro_star'].includes(careerEpilogue(c).legacy),
  ],
];

it(`nations : ${N} carrières par profil et par nation`, () => {
  const runs: Record<string, GameState[]> = {};
  for (const nation of ['FR', 'US']) {
    if (!NATIONS.includes(nation)) {
      runs[`${nation}-hasard`] = [];
      runs[`${nation}-bon`] = [];
      continue;
    }
    runs[`${nation}-hasard`] = Array.from({ length: N }, (_, i) => play(`N${i}`, false, nation));
    runs[`${nation}-bon`] = Array.from({ length: N }, (_, i) => play(`N${i}`, true, nation));
  }
  const pct = (list: GameState[], test: (c: GameState) => boolean) =>
    list.length === 0 ? '—' : `${((list.filter(test).length / list.length) * 100).toFixed(1)} %`;
  const target = (nation: string, key: string) => {
    const goal = balance.targets?.[`nation_${nation}_${key}`];
    return goal && typeof goal !== 'string' ? goal : undefined;
  };
  const cell = (list: GameState[], test: (c: GameState) => boolean, goal?: number) =>
    goal === undefined || goal === 0 ? pct(list, test) : `${pct(list, test)} (${goal})`;
  const rows = MILESTONES.map(
    ([key, label, test]) =>
      `| ${label} | ${cell(runs['FR-hasard']!, test, target('fr', key)?.hasard)} | ${cell(runs['FR-bon']!, test, target('fr', key)?.bonJoueur)} | ${pct(runs['US-hasard']!, test)} | ${cell(runs['US-bon']!, test, target('us', key)?.bonJoueur)} |`,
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
