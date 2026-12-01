/**
 * Traits et tempérament (2.7) : fréquence de chaque trait et de chaque tempérament en fin de
 * carrière, par nation et par profil (au hasard, « bon joueur »). Lancer :
 * BALANCE_FILE=packages/content/balance/traits.sim.ts pnpm balance
 */
import { TRAIT_IDS, CHARACTER_TAGS, PLAY_STYLES, temperamentOf } from '@hd/engine';
import { it } from 'vitest';
import { play } from './players';

const N = Number(process.env.BALANCE_N ?? 400);
const NATIONS = (process.env.BALANCE_NATIONS ?? 'US,FR').split(',');

it('mesure la fréquence des traits et des tempéraments', () => {
  const rows: string[] = [];
  for (const nation of NATIONS) {
    for (const smart of [false, true]) {
      const traits: Record<string, number> = Object.fromEntries(TRAIT_IDS.map((k) => [k, 0]));
      const temps: Record<string, number> = Object.fromEntries(CHARACTER_TAGS.map((k) => [k, 0]));
      let count = 0;
      const styles: Record<string, number> = Object.fromEntries(PLAY_STYLES.map((k) => [k, 0]));
      const diag: Record<string, number[]> = {
        clutch: [],
        scandals: [],
        image: [],
        coach: [],
        mates: [],
        lead: [],
        pro: [],
        tp: [],
      };
      let discipline = 0;
      for (let i = 0; i < N; i++) {
        const career = play(`TRAIT-${nation}-${smart ? 'S' : 'R'}-${i}`, smart, nation);
        for (const t of career.personality.traits ?? []) traits[t.id]! += 1;
        count += career.personality.traits?.length ?? 0;
        discipline += career.personality.discipline;
        diag.clutch.push(career.personality.clutch ?? 0);
        diag.scandals.push((career.personality.scandals ?? 0) + career.sponsors.dropped);
        diag.image.push(career.sponsors.image);
        diag.coach.push(career.relations.coach);
        diag.mates.push(career.relations.teammates);
        diag.lead.push(career.player.attributes.leadership);
        const pro = career.career.seasons.filter((s) =>
          ['nba', 'g_league', 'euro_pro'].includes(s.phase ?? ''),
        );
        diag.pro.push(pro.length);
        diag.tp.push(
          Math.max(
            0,
            ...career.career.seasons
              .filter((s) => s.totals.games >= 20 && s.totals.tpa >= 3 * s.totals.games)
              .map((s) => Math.round((100 * s.totals.tpm) / s.totals.tpa)),
          ),
        );
        if (career.personality.style) styles[career.personality.style]! += 1;
        const temp = temperamentOf(career.personality);
        if (temp) temps[temp]! += 1;
      }
      const pct = (v: number) => `${((100 * v) / N).toFixed(1)}%`;
      rows.push(
        `${nation} ${smart ? 'bon joueur' : 'au hasard'} — ${(count / N).toFixed(1)} traits, discipline ${(discipline / N).toFixed(0)}\n  traits : ${Object.entries(
          traits,
        )
          .map(([k, v]) => `${k}=${pct(v)}`)
          .join(' ')}\n  tempéraments : ${Object.entries(temps)
          .map(([k, v]) => `${k}=${pct(v)}`)
          .join(' ')}\n  identités : ${Object.entries(styles)
          .map(([k, v]) => `${k}=${pct(v)}`)
          .join(' ')}\n  diag : ${Object.entries(diag)
          .map(([k, v]) => {
            const q = [...v].sort((a, b) => a - b);
            return `${k} p50=${q[Math.floor(q.length / 2)]} p80=${q[Math.floor(q.length * 0.8)]} p95=${q[Math.floor(q.length * 0.95)]}`;
          })
          .join(' | ')}`,
      );
    }
  }
  console.log(`\nTraits (${N} carrières par ligne)\n${rows.join('\n')}`);
});
