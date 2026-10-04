/**
 * Simulation d'équilibre : joue des milliers de carrières avec deux profils de joueur (au hasard,
 * et un « bon joueur » qui fait de bons choix), mesure la fréquence de chaque grand jalon et la
 * compare aux cibles de packages/data/balance/balance.json.
 *
 * Lancer : pnpm balance (BALANCE_N=3000 pnpm balance pour plus de précision ;
 * BALANCE_NATION=FR pnpm balance pour le parcours français).
 */
import { rawContent } from '../src';
import {
  ContentPackSchema,
  balance,
  EntourageSchema,
  FamilyBackgroundSchema,
  LifestyleSchema,
  POSITIONS,
  Rng,
  acknowledgeOutcome,
  careerEpilogue,
  choose,
  getTurnView,
  newGame,
  prepareTurn,
  rollIdentity,
  type GameState,
  type TurnView,
} from '@hd/engine';
import { it } from 'vitest';

const content = ContentPackSchema.parse(rawContent);
const N = Number(process.env.BALANCE_N ?? 1500);
const NATION = process.env.BALANCE_NATION ?? 'US';

const TIER: Record<string, number> = {
  power: 5,
  mid_major: 4,
  low_major: 3,
  d2: 2,
  juco: 1,
  prep_year: 2,
};
const ODDS: Record<string, number> = { favorable: 3, uncertain: 1, risky: -1 };

/** « Bon joueur » : progression, options favorables, meilleurs programmes, contrats et sélections. */
function smartPick(view: Extract<TurnView, { kind: 'event' }>, rng: Rng, state: GameState) {
  const available = view.options.filter((o) => o.available);
  const score = (o: (typeof available)[number]) => {
    if (o.school) return o.school.profile.level + o.school.profile.coaching;
    if (o.commit) return TIER[o.commit] ?? 0;
    if (o.offer)
      return o.offer.contract
        ? o.offer.contract.salary / 1e6 + (o.offer.teamStrength ?? 70) / 10
        : -5;
    if (o.sponsorOffer) return o.sponsorOffer.contract ? 2 : 0;
    // Filière française : le meilleur encadrement accessible, puis les meilleurs contrats.
    if (o.youthClub)
      return { u15_elite: 4, pole: 3, top_club: 2, home_club: 1 }[o.youthClub.kind] ?? 0;
    if (o.academyOffer)
      return (
        { insep: 10, academy: 6, prep_school: 5, trials: 2, stay: 0 }[o.academyOffer.kind] ?? 0
      );
    if (o.euroOffer) {
      const e = o.euroOffer;
      if (e.kind === 'nba') return 20;
      if (e.kind === 'retire') return -10;
      if (e.kind === 'pro' || (e.kind === 'stay' && e.level === 'pro'))
        return 8 + (e.contract?.salary ?? 0) / 100_000;
      return { stagiaire: 6, stay: 5, ncaa: 4, amateur: 1 }[e.kind] ?? 0;
    }
    if (view.event.dynamic === 'transfer_portal')
      return o.transfer ? o.transfer.profile.level / 20 : 2.5;
    const option = view.event.options.find((x) => x.id === o.id)!;
    let s = o.odds ? ODDS[o.odds]! : 0;
    for (const e of [...option.effects, ...(o.odds === 'favorable' ? option.onSuccess : [])]) {
      if ('attribute' in e) s += e.delta * 1.5;
      if ('status' in e) s += e.status === 'fatigue' ? -e.delta / 10 : e.delta / 4;
      if ('relation' in e && e.relation === 'coach') s += e.delta / 5;
      // Les notes comptent tant qu'il faut rester éligible ; sinon, priorité au basket.
      if ('gpa' in e) s += e.gpa * (state.academics.gpa < 2.6 ? 8 : 1);
      if ('setFocus' in e)
        s +=
          e.setFocus === 'basketball'
            ? state.academics.gpa >= 2.6
              ? 3
              : -2
            : e.setFocus === 'balanced'
              ? 1
              : state.academics.gpa < 2.3
                ? 3
                : -1;
      if ('nationalTeam' in e) s += 3;
      if ('declineNationalTeam' in e) s -= 5;
      if ('setFlag' in e && (e.setFlag === 'retire' || e.setFlag === 'contract_overseas')) s -= 6;
      if ('setFlag' in e && e.setFlag === 'contract_nba') s += 6;
      if ('subscribe' in e) s += 1;
    }
    return s + rng.float() * 0.5;
  };
  return available.reduce((best, o) => (score(o) > score(best) ? o : best));
}

function play(seed: string, smart: boolean): GameState {
  const rng = Rng.fromSeed(`balance:${seed}`);
  let state = prepareTurn(
    newGame({
      seed,
      gameVersion: 'balance',
      now: '2026-10-03T00:00:00.000Z',
      setup: {
        nationality: NATION,
        position: rng.pick(POSITIONS),
        background: rng.pick(FamilyBackgroundSchema.options),
        lifestyle: rng.pick(LifestyleSchema.options),
        entourage: rng.pick(EntourageSchema.options),
        identity: rollIdentity(NATION, seed),
      },
    }),
    content,
  );
  for (let turn = 0; turn < 900; turn++) {
    const view = getTurnView(state, content);
    if (view.kind === 'end_of_content') break;
    const available = view.options.filter((o) => o.available);
    const signed = available.filter((o) => o.offer?.contract);
    const option = smart
      ? smartPick(view, rng, state)
      : signed.length > 0 && rng.chance(0.85)
        ? rng.pick(signed)
        : rng.pick(available);
    state = acknowledgeOutcome(choose(state, content, option.id));
  }
  return state;
}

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
  const random = Array.from({ length: N }, (_, i) => play(`R${i}`, false));
  const good = Array.from({ length: N }, (_, i) => play(`R${i}`, true));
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
