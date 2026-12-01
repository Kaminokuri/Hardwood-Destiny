import { getNationData } from '@hd/data';
import { z } from 'zod';
import { Rng } from '../core/rng';
import type { CareerPhase, GameState } from '../core/state';
import { drawName } from '../player/identity';
import { overallRating } from '../player/overall';
import { SchoolSchema } from '../player/school';
import { computeRole } from '../season/role';
import { RoleSchema, type Role } from '../season/types';
import { EURO_ROSTER_OFFSET, isAmateurClub, worldOf } from './europe/europe';
import { clubRating } from './europe/leagues';
import { NBA_ROSTER_OFFSET } from './pro/nba';

/**
 * Changement d'équipe annoncé au joueur : transfert, signature, arrivée en NBA, départ pour
 * l'Europe, nouveau club, université, lycée. Mis en scène sur l'écran de résultat.
 */
export const TeamChangeSchema = z.object({
  kind: z.enum([
    'trade',
    'signed',
    'nba',
    'g_league',
    'europe',
    'club',
    'loan',
    'loan_return',
    'college',
    'college_transfer',
    'school',
  ]),
  /** Équipe quittée (absente : première équipe connue). */
  from: z.string().optional(),
  /** Nouvelle équipe (identifiant ; pour un lycée, voir `school`). */
  to: z.string(),
  /** Nouveau lycée (les lycées locaux n'ont pas de nom dans les données). */
  school: SchoolSchema.optional(),
  /** Rôle attendu dans la nouvelle équipe. */
  role: RoleSchema.optional(),
  /** Transfert : raison (clé de traduction) et joueur parti dans l'autre sens. */
  reason: z.enum(['minutes', 'contender', 'rebuild', 'salary']).optional(),
  counterpart: z.object({ firstName: z.string(), lastName: z.string() }).optional(),
  /** Contrat qui accompagne le changement (salaire annuel brut et durée). */
  contract: z
    .object({
      salary: z.number().int(),
      years: z.number().int(),
      currency: z.enum(['USD', 'EUR']),
    })
    .optional(),
});
export type TeamChange = z.infer<typeof TeamChangeSchema>;

/** Équipe actuelle du joueur, quelle que soit la phase (absente pendant la draft ou à la retraite). */
export function teamOf(state: GameState): string | undefined {
  switch (state.phase) {
    case 'high_school':
      return state.school?.id;
    case 'ncaa':
      return state.college?.teamId;
    case 'g_league':
    case 'nba':
      return state.pro.contract?.teamId;
    case 'fr_youth':
    case 'euro_pro':
      return state.europe?.clubId;
    default:
      return undefined;
  }
}

/** Rôle attendu dans l'équipe : celui de la saison en cours, sinon une estimation d'après l'effectif. */
export function expectedRole(state: GameState): Role | undefined {
  if (state.season) return state.season.role;
  const overall = overallRating(state.player.attributes, state.player.position.primary);
  if (state.phase === 'nba' && state.pro.teamRating !== undefined) {
    return computeRole(overall, state.pro.teamRating + NBA_ROSTER_OFFSET, 0);
  }
  const club = state.europe?.clubId;
  if (state.phase === 'euro_pro' && club && !isAmateurClub(club)) {
    return computeRole(overall, clubRating(worldOf(state), club) + EURO_ROSTER_OFFSET, 0);
  }
  return undefined;
}

/**
 * Raison d'un transfert, d'après la situation : un remplaçant part chercher des minutes, un
 * prétendant au titre recrute, une équipe en reconstruction se sépare de ses vétérans, sinon la
 * masse salariale.
 */
export function tradeReason(
  previousRole: Role | undefined,
  oldStrength: number | undefined,
  newStrength: number,
  age: number,
): NonNullable<TeamChange['reason']> {
  if (previousRole === 'bench' || previousRole === 'rotation') return 'minutes';
  if (oldStrength !== undefined && newStrength >= oldStrength + 2) return 'contender';
  if (age >= 29) return 'rebuild';
  return 'salary';
}

/** Joueur envoyé dans l'autre sens lors d'un transfert (nom généré, stable pour un tour donné). */
export function tradeCounterpart(state: GameState): { firstName: string; lastName: string } {
  const rng = Rng.fromSeed(`${state.rng.seed}:trade:${state.clock.turnNumber}`);
  return drawName('US', rng.pick(getNationData('US').places.regions).code, rng);
}

/** Nature d'un changement d'équipe, d'après les phases avant et après. */
function kindOf(before: CareerPhase, after: CareerPhase): TeamChange['kind'] {
  if (after === 'nba') return before === 'nba' ? 'signed' : 'nba';
  if (after === 'g_league') return 'g_league';
  if (after === 'fr_youth' || after === 'euro_pro') {
    return before === 'fr_youth' || before === 'euro_pro' ? 'club' : 'europe';
  }
  if (after === 'ncaa') return before === 'ncaa' ? 'college_transfer' : 'college';
  return 'school';
}

/**
 * Changement d'équipe survenu pendant un tour (choix, puis passage de saison), à annoncer.
 * `before` : équipe et phase au début du tour (ou dernière équipe connue).
 */
export function detectTeamChange(
  before: { team: string | undefined; phase: CareerPhase },
  state: GameState,
  trade?: Pick<TeamChange, 'reason' | 'counterpart'>,
): TeamChange | undefined {
  const to = teamOf(state);
  if (!to || to === before.team) return undefined;
  // Premier lycée et premier club de jeunes : déjà annoncés par le choix lui-même.
  if (!before.team && (state.phase === 'high_school' || state.phase === 'fr_youth'))
    return undefined;
  const base = trade ? 'trade' : kindOf(before.phase, state.phase);
  // Europe : un prêt d'une saison, ou le retour dans le club prêteur.
  const kind =
    base === 'club' && state.europe?.loan
      ? 'loan'
      : base === 'club' && state.flags.includes('back_from_loan')
        ? 'loan_return'
        : base;
  const role = expectedRole(state);
  const nba = state.phase === 'nba' || state.phase === 'g_league' ? state.pro.contract : undefined;
  const euro = state.phase === 'euro_pro' ? state.europe?.contract : undefined;
  const contract = nba
    ? { salary: nba.salary, years: nba.years, currency: 'USD' as const }
    : euro && euro.kind === 'pro'
      ? { salary: euro.salary, years: euro.years, currency: 'EUR' as const }
      : undefined;
  return {
    kind,
    ...(before.team ? { from: before.team } : {}),
    to,
    ...(state.phase === 'high_school' && state.school ? { school: state.school } : {}),
    ...(role ? { role } : {}),
    ...(trade ?? {}),
    ...(contract && kind !== 'trade' ? { contract } : {}),
  };
}

/**
 * Rôle prévu dans l'équipe d'une offre (2.8, cartes du mercato) : estimé comme le rôle de début de
 * saison, d'après l'effectif de l'équipe (NBA) ou du club (Europe). Indéfini sans effectif connu.
 */
export function plannedRole(
  state: GameState,
  target: { nbaStrength?: number | undefined; clubId?: string | undefined },
): Role | undefined {
  const overall = overallRating(state.player.attributes, state.player.position.primary);
  if (target.nbaStrength !== undefined) {
    return computeRole(overall, target.nbaStrength + NBA_ROSTER_OFFSET, 0);
  }
  if (target.clubId && !isAmateurClub(target.clubId)) {
    return computeRole(overall, clubRating(worldOf(state), target.clubId) + EURO_ROSTER_OFFSET, 0);
  }
  return undefined;
}
