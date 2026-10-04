import { z } from 'zod';
import { balance } from '@hd/data';
import { ageOn } from '../core/date';
import type { Rng } from '../core/rng';
import type { GameState } from '../core/state';
import { overallRating } from '../player/overall';
import { computeRole } from '../season/role';
import { simulateGame } from '../season/simulate';
import { GameRecordSchema, addLines, EMPTY_LINE, type GameRecord } from '../season/types';

/** Compétitions de sélections nationales jouées par Team USA. */
export const TOURNAMENTS = ['u17_world_cup', 'u19_world_cup', 'world_cup', 'olympics'] as const;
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

/** Sélections adverses (codes de pays, noms dans les traductions). */
const OPPONENTS = ['FR', 'RS', 'ES', 'AU', 'DE', 'GR', 'LT', 'SI', 'CA', 'AR', 'TR', 'NG'] as const;

/** Force de Team USA et de ses adversaires (échelle des attributs) selon la compétition. */
const LEVELS: Record<TournamentId, { usa: number; field: number }> = {
  u17_world_cup: { usa: 59, field: 52 },
  u19_world_cup: { usa: 66, field: 58 },
  world_cup: { usa: 83, field: 74 },
  olympics: { usa: 85, field: 75 },
};

/** Tournoi organisé une année donnée, pour une catégorie d'âge. */
function tournamentsOf(year: number): TournamentId[] {
  const list: TournamentId[] = [year % 2 === 0 ? 'u17_world_cup' : 'u19_world_cup'];
  if (year % 4 === 0) list.push('olympics');
  else if (year % 4 === 3) list.push('world_cup');
  return list;
}

const recentAwardBonus = (state: GameState) => {
  const last = state.career.seasons.filter((s) => s.phase === 'nba').at(-1);
  const awards = last?.awards ?? [];
  return (
    (awards.includes('mvp') ? 10 : 0) +
    (awards.includes('all_nba') ? 6 : 0) +
    (awards.includes('all_star') ? 4 : 0)
  );
};

/**
 * Convocation de l'été : les meilleurs jeunes (étoiles du recrutement, niveau) pour les Coupes du
 * monde U17 et U19, l'élite de la NBA pour la Coupe du monde FIBA et les Jeux olympiques.
 */
export function nationalTeamInvite(state: GameState, year: number): TournamentId | undefined {
  // Team USA ne convoque que des Américains (les autres sélections arrivent avec leur nation).
  if (state.player.identity.nationality !== 'US') return undefined;
  const age = ageOn(state.player.identity.birthDate, `${year}-07-01`);
  const overall = overallRating(state.player.attributes, state.player.position.primary);
  const stars = state.recruiting.stars;
  const rules = balance.international;
  for (const id of tournamentsOf(year)) {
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
  state.flags.push('intl_invite', `intl_${id}`);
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
  const level = LEVELS[invite.id];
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
  };
  const pool = [...OPPONENTS];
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
    if (play(draw(2.5), 2)) medal = play(draw(3.5), 3) ? 'gold' : 'silver';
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
