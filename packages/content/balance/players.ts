/**
 * Profils de joueurs simulés pour l'équilibrage : au hasard, ou « bon joueur » qui fait de bons choix.
 */
import { rawContent } from '../src';
import {
  ContentPackSchema,
  EntourageSchema,
  FamilyBackgroundSchema,
  LifestyleSchema,
  POSITIONS,
  Rng,
  acknowledgeOutcome,
  choose,
  getTurnView,
  newGame,
  prepareTurn,
  rollIdentity,
  type GameState,
  type TurnView,
} from '@hd/engine';

const content = ContentPackSchema.parse(rawContent);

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
      // Un jeune qui ne joue pas part en prêt pour avoir des minutes.
      if (e.kind === 'loan') return 9;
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
      // Depuis l'Europe, un bon joueur tente la draft quand il est projeté.
      if ('setFlag' in e && e.setFlag === 'declared_draft' && view.event.phase === 'euro_pro')
        s += 4;
      if ('subscribe' in e) s += 1;
    }
    return s + rng.float() * 0.5;
  };
  return available.reduce((best, o) => (score(o) > score(best) ? o : best));
}

export function play(seed: string, smart: boolean, nation = 'US'): GameState {
  const rng = Rng.fromSeed(`balance:${seed}`);
  let state = prepareTurn(
    newGame({
      seed,
      gameVersion: 'balance',
      now: '2026-10-03T00:00:00.000Z',
      setup: {
        nationality: nation,
        position: rng.pick(POSITIONS),
        background: rng.pick(FamilyBackgroundSchema.options),
        lifestyle: rng.pick(LifestyleSchema.options),
        entourage: rng.pick(EntourageSchema.options),
        identity: rollIdentity(nation, seed),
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
