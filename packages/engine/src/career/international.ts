import { z } from 'zod';
import { balance } from '@hd/data';
import { ageOn } from '../core/date';
import type { Rng } from '../core/rng';
import type { GameState } from '../core/state';
import { overallRating } from '../player/overall';
import { computeRole } from '../season/role';
import { simulateGame } from '../season/simulate';
import { GameRecordSchema, addLines, EMPTY_LINE, type GameRecord } from '../season/types';

/** Compétitions de sélections nationales (Team USA, Équipe de France). */
export const TOURNAMENTS = [
  'u17_world_cup',
  'u19_world_cup',
  'world_cup',
  'olympics',
  'u16_eurobasket',
  'u18_eurobasket',
  'u20_eurobasket',
  'eurobasket',
] as const;
export type TournamentId = (typeof TOURNAMENTS)[number];

export const MedalSchema = z.enum(['gold', 'silver', 'bronze']);
export type Medal = z.infer<typeof MedalSchema>;

export const TournamentRecordSchema = z.object({
  id: z.enum(TOURNAMENTS),
  year: z.number().int(),
  /** Absent : pas de médaille. */
  medal: MedalSchema.optional(),
  games: z.array(GameRecordSchema),
  /** Rôle du joueur dans la sélection. */
  role: z.enum(['bench', 'rotation', 'starter', 'star']).optional(),
});
export type TournamentRecord = z.infer<typeof TournamentRecordSchema>;

export const InternationalStateSchema = z.object({
  /** Convocation de l'été en cours (année du tournoi). */
  invite: z.object({ id: z.enum(TOURNAMENTS), year: z.number().int() }).optional(),
  tournaments: z.array(TournamentRecordSchema),
});
export type InternationalState = z.infer<typeof InternationalStateSchema>;

/** Sélections du monde entier (codes de pays, noms dans les traductions). */
const WORLD = [
  'US',
  'FR',
  'RS',
  'ES',
  'AU',
  'DE',
  'GR',
  'LT',
  'SI',
  'CA',
  'AR',
  'TR',
  'NG',
] as const;
/** Sélections européennes (EuroBasket). */
const EUROPE = ['FR', 'RS', 'ES', 'DE', 'GR', 'LT', 'SI', 'TR', 'IT', 'LV', 'PL'] as const;

const EUROPEAN_TOURNAMENTS = new Set<TournamentId>([
  'u16_eurobasket',
  'u18_eurobasket',
  'u20_eurobasket',
  'eurobasket',
]);

/** Programme d'une sélection : force de l'équipe et de ses adversaires selon la compétition. */
const LEVELS: Record<string, Partial<Record<TournamentId, { usa: number; field: number }>>> = {
  US: {
    u17_world_cup: { usa: 59, field: 52 },
    u19_world_cup: { usa: 66, field: 58 },
    world_cup: { usa: 79, field: 75 },
    olympics: { usa: 80, field: 76 },
  },
  FR: {
    u16_eurobasket: { usa: 55, field: 53 },
    u17_world_cup: { usa: 58, field: 56 },
    u18_eurobasket: { usa: 60, field: 58 },
    u19_world_cup: { usa: 64, field: 62 },
    u20_eurobasket: { usa: 65, field: 63 },
    eurobasket: { usa: 77, field: 75 },
    world_cup: { usa: 77, field: 76 },
    olympics: { usa: 78, field: 77 },
  },
};

const levelOf = (nation: string, id: TournamentId) =>
  LEVELS[nation]?.[id] ?? { usa: 70, field: 66 };

/** Adversaires d'une sélection pour une compétition (sans elle-même). */
function opponentsOf(nation: string, id: TournamentId): string[] {
  const pool: readonly string[] = EUROPEAN_TOURNAMENTS.has(id) ? EUROPE : WORLD;
  return pool.filter((code) => code !== nation);
}

/** Tournois organisés une année donnée, selon la nation (jeunes, puis seniors). */
function tournamentsOf(nation: string, year: number): TournamentId[] {
  const list: TournamentId[] = [year % 2 === 0 ? 'u17_world_cup' : 'u19_world_cup'];
  if (nation === 'FR') list.push('u16_eurobasket', 'u18_eurobasket', 'u20_eurobasket');
  if (year % 4 === 0) list.push('olympics');
  else if (year % 4 === 3) list.push('world_cup');
  else if (year % 4 === 1 && nation === 'FR') list.push('eurobasket');
  return list;
}

/** Tournois de jeunes et limite d'âge (âge dans l'année de la compétition). */
const YOUTH_AGE: Partial<Record<TournamentId, number>> = {
  u16_eurobasket: 16,
  u17_world_cup: 17,
  u18_eurobasket: 18,
  u19_world_cup: 19,
  u20_eurobasket: 20,
};
export const isYouthTournament = (id: TournamentId) => id in YOUTH_AGE;

const recentAwardBonus = (state: GameState) => {
  const last = state.career.seasons
    .filter((s) => s.phase === 'nba' || s.phase === 'euro_pro')
    .at(-1);
  const awards = last?.awards ?? [];
  return (
    (awards.includes('mvp') ? 10 : 0) +
    (awards.includes('all_nba') ? 6 : 0) +
    (awards.includes('all_star') ? 4 : 0) +
    (awards.includes('euro_mvp') ? 5 : 0) +
    (awards.includes('euro_all_league') ? 3 : 0) +
    (awards.includes('euroleague_champion') ? 3 : 0)
  );
};

/**
 * Équipe de France : les jeunes les plus forts de leur âge (détection, INSEP et tournoi Next
 * Generation aident), puis l'élite des joueurs français, en NBA comme en Europe.
 */
function frenchInvite(state: GameState, year: number, age: number, overall: number) {
  const rules = balance.international.fr;
  const spotted =
    (state.flags.includes('detected_ligue') ? 1 : 0) +
    (state.europe?.track === 'insep' ? 2 : 0) +
    (state.flags.includes('ngt_star') ? 2 : 0);
  const youth: Record<string, number> = {
    u16_eurobasket: rules.u16Overall,
    u17_world_cup: rules.u17Overall,
    u18_eurobasket: rules.u18Overall,
    u19_world_cup: rules.u19Overall,
    u20_eurobasket: rules.u20Overall,
  };
  const candidates = tournamentsOf('FR', year);
  // Coupe du monde des jeunes d'abord, puis l'EuroBasket de sa catégorie d'âge.
  const ordered = [
    ...candidates.filter((id) => id.endsWith('world_cup') && id !== 'world_cup'),
    ...candidates.filter((id) => id.endsWith('eurobasket') && id !== 'eurobasket'),
  ];
  for (const id of ordered) {
    const limit = YOUTH_AGE[id]!;
    if (age <= limit && age >= limit - 2 && overall + spotted >= youth[id]!) return id;
  }
  const senior = candidates.find((id) => !isYouthTournament(id));
  const pro = ['euro_pro', 'nba', 'g_league'].includes(state.phase);
  const capped = state.flags.includes('fr_capped') ? rules.cappedBonus : 0;
  if (
    senior &&
    pro &&
    age <= 36 &&
    overall + recentAwardBonus(state) + capped >= rules.seniorScore
  ) {
    return senior;
  }
  return undefined;
}

/**
 * Convocation de l'été : les meilleurs jeunes (étoiles du recrutement, niveau) pour les Coupes du
 * monde U17 et U19, l'élite de la NBA pour la Coupe du monde FIBA et les Jeux olympiques.
 */
export function nationalTeamInvite(state: GameState, year: number): TournamentId | undefined {
  const nation = state.player.identity.nationality;
  const age = ageOn(state.player.identity.birthDate, `${year}-07-01`);
  const overall = overallRating(state.player.attributes, state.player.position.primary);
  if (nation === 'FR') return frenchInvite(state, year, age, overall);
  // Seules Team USA et l'Équipe de France ont un programme pour l'instant.
  if (nation !== 'US') return undefined;
  const stars = state.recruiting.stars;
  const rules = balance.international;
  for (const id of tournamentsOf('US', year)) {
    if (id === 'u17_world_cup' && state.phase === 'high_school' && age <= 17) {
      if (stars >= 5 || (stars >= 4 && overall >= rules.u17Overall)) return id;
    }
    if (
      id === 'u19_world_cup' &&
      age <= 19 &&
      (state.phase === 'high_school' || state.phase === 'ncaa')
    ) {
      if (
        stars >= 5 ||
        (stars >= 4 && overall >= rules.u19Overall) ||
        overall >= rules.u19OpenOverall
      ) {
        return id;
      }
    }
    if ((id === 'world_cup' || id === 'olympics') && state.phase === 'nba' && age <= 36) {
      if (overall + recentAwardBonus(state) >= rules.seniorScore) return id;
    }
  }
  return undefined;
}

/** Ouvre la convocation de l'été (drapeau lu par les événements). */
export function openNationalTeamInvite(state: GameState, year: number): void {
  state.international ??= { tournaments: [] };
  if (state.international.invite?.year === year) return;
  if (state.international.tournaments.some((t) => t.year === year)) return;
  const id = nationalTeamInvite(state, year);
  if (!id) return;
  state.international.invite = { id, year };
  state.flags = state.flags.filter((f) => !f.startsWith('intl_'));
  state.flags.push(
    'intl_invite',
    `intl_${id}`,
    isYouthTournament(id) ? 'intl_youth' : 'intl_senior',
  );
}

/**
 * Joue le tournoi : trois matchs de poule (deux victoires pour passer), quart, demie, puis finale
 * ou match pour la troisième place. `teamBonus` : apport du joueur selon le rôle choisi.
 */
export function playTournament(
  state: GameState,
  rng: Rng,
  teamBonus: number,
): TournamentRecord | undefined {
  const invite = state.international?.invite;
  if (!invite) return undefined;
  const nation = state.player.identity.nationality;
  const level = levelOf(nation, invite.id);
  const overall = overallRating(state.player.attributes, state.player.position.primary);
  // Rôle dans la sélection : le niveau du joueur face aux autres sélectionnés, et le rôle
  // qu'il a choisi d'endosser (un leader ou un scoreur affirmé reçoit plus de ballons).
  const roster = level.usa - 3;
  const role = computeRole(overall, roster, teamBonus * 20);
  const usa = level.usa + teamBonus + (overall - roster) * 0.15;
  const context = {
    attributes: state.player.attributes,
    role,
    rosterRating: roster,
    fatigue: state.status.fatigue,
    gameMinutes: 40,
    ...(state.personality.style ? { style: state.personality.style } : {}),
  };
  const pool = opponentsOf(nation, invite.id);
  const draw = (strength: number) => {
    const code = pool.splice(rng.int(0, pool.length - 1), 1)[0]!;
    return { id: `nat.${code}`, rating: level.field + strength + rng.normal(0, 2) };
  };
  const games: GameRecord[] = [];
  const play = (opponent: { id: string; rating: number }, round?: number) => {
    const game = simulateGame(rng, context, usa, opponent, round);
    games.push(game);
    return game.win;
  };
  let groupWins = 0;
  for (let i = 0; i < 3; i++) if (play(draw(-2 + i * 1.5))) groupWins++;
  let medal: Medal | undefined;
  if (groupWins >= 2 && play(draw(1), 1)) {
    if (play(draw(2.5), 2)) medal = play(draw(8), 3) ? 'gold' : 'silver';
    else medal = play(draw(2), 3) ? 'bronze' : undefined;
  }
  const record: TournamentRecord = {
    id: invite.id,
    year: invite.year,
    games,
    role,
    ...(medal ? { medal } : {}),
  };
  state.international!.tournaments.push(record);
  delete state.international!.invite;
  state.flags = state.flags.filter((f) => !f.startsWith('intl_'));
  if (medal === 'gold' && !state.flags.includes(`gold_${invite.id}`))
    state.flags.push(`gold_${invite.id}`);
  return record;
}

/** La convocation est déclinée : pas de tournoi cet été. */
export function declineNationalTeam(state: GameState): void {
  if (state.international) delete state.international.invite;
  state.flags = state.flags.filter((f) => !f.startsWith('intl_'));
}

/** Statistiques cumulées d'un tournoi. */
export function tournamentLine(record: TournamentRecord) {
  return record.games.reduce((sum, g) => addLines(sum, g.line), { ...EMPTY_LINE });
}
