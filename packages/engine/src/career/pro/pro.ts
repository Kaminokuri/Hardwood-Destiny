import { teams } from '@hd/data';
import { z } from 'zod';
import type { Rng } from '../../core/rng';
import type { GameState } from '../../core/state';

/** Types de contrats professionnels. */
export const ContractKindSchema = z.enum([
  'rookie_scale',
  'second_round',
  'two_way',
  'exhibit_10',
  'g_league',
  'standard',
  'max',
  'ten_day',
]);
export type ContractKind = z.infer<typeof ContractKindSchema>;

export const ContractSchema = z.object({
  kind: ContractKindSchema,
  /** Équipe NBA (contrats NBA, two-way, Exhibit 10) ou G League (contrat G League). */
  teamId: z.string(),
  startSeason: z.string(),
  years: z.number().int().min(1),
  /** Salaire annuel brut (USD). */
  salary: z.number().int().min(0),
  guaranteed: z.boolean(),
});
export type Contract = z.infer<typeof ContractSchema>;

export const DraftResultSchema = z.object({
  season: z.string(),
  round: z.number().int().min(1).max(2),
  pick: z.number().int().min(1).max(60),
  teamId: z.string(),
});
export type DraftResult = z.infer<typeof DraftResultSchema>;

/** Carrière professionnelle. */
export const ProStateSchema = z.object({
  /** Bonus ou malus de cote auprès des équipes NBA (combine, entretiens). */
  draftStock: z.number(),
  draft: DraftResultSchema.optional(),
  /** Non drafté lors d'une draft. */
  undrafted: z.boolean().optional(),
  contract: ContractSchema.optional(),
  /** Équipe de G League où joue le joueur. */
  gLeagueTeamId: z.string().optional(),
  /** Appels en NBA (contrats de 10 jours) cette saison. */
  callUps: z.number().int().min(0),
  /** Saisons de G League jouées (au-delà de 5 sans contrat NBA : départ à l'étranger). */
  gLeagueSeasons: z.number().int().min(0).default(0),
  /** Force prévue de l'équipe NBA pour la prochaine saison (choisie en free agency). */
  teamRating: z.number().optional(),
  /** Fin de carrière : retraite ou départ à l'étranger. */
  exit: z
    .object({
      season: z.string(),
      age: z.number().int(),
      kind: z.enum(['retired', 'overseas']),
      reason: z.enum(['choice', 'age', 'no_offers', 'g_league']),
    })
    .optional(),
  /** Blessure en cours : matchs restants à manquer. */
  injury: z
    .object({
      severity: z.enum(['minor', 'moderate', 'severe']),
      gamesLeft: z.number().int().min(0),
    })
    .optional(),
});
export type ProState = z.infer<typeof ProStateSchema>;

export const INITIAL_PRO: ProState = { draftStock: 0, callUps: 0, gLeagueSeasons: 0 };

/** Saisons de G League au-delà desquelles un joueur sans contrat NBA part à l'étranger. */
export const MAX_G_LEAGUE_SEASONS = 5;

/**
 * Échelle des salaires rookies du 1er tour (USD, approximation 2026-27 à vérifier) :
 * environ 13,8 M$ pour le 1er choix, 2,6 M$ pour le 30e.
 */
const ROOKIE_SCALE: [pick: number, salary: number][] = [
  [1, 13_800_000],
  [5, 9_200_000],
  [10, 6_200_000],
  [14, 4_900_000],
  [20, 3_400_000],
  [25, 2_900_000],
  [30, 2_600_000],
];

export function rookieScale(pick: number): number {
  for (let i = 1; i < ROOKIE_SCALE.length; i++) {
    const [p1, s1] = ROOKIE_SCALE[i]!;
    const [p0, s0] = ROOKIE_SCALE[i - 1]!;
    if (pick <= p1) return Math.round(s0 + ((s1 - s0) * (pick - p0)) / (p1 - p0));
  }
  return ROOKIE_SCALE[ROOKIE_SCALE.length - 1]![1];
}

/** Salaires de référence (USD, approximations 2026-27 à vérifier). */
export const SALARY = {
  /** Salaire minimum d'un rookie NBA. */
  minimum: 1_300_000,
  /** Contrat two-way : la moitié du minimum. */
  twoWay: 650_000,
  /** Contrat G League standard. */
  gLeague: 42_000,
  /** Prime Exhibit 10 si le joueur reste en G League. */
  exhibit10: 80_000,
} as const;

/** Part du salaire qui reste après impôts et commission d'agent. */
export const NET_RATE: Record<ContractKind, number> = {
  rookie_scale: 0.56,
  second_round: 0.58,
  standard: 0.56,
  max: 0.54,
  ten_day: 0.6,
  two_way: 0.62,
  exhibit_10: 0.7,
  g_league: 0.78,
};

const nbaTeams = () => teams.filter((t) => t.level === 'nba');
const gLeagueTeams = () => teams.filter((t) => t.level === 'g_league');

/** Équipe de G League affiliée à une équipe NBA (ou une équipe au hasard). */
export function affiliateOf(nbaTeamId: string | undefined, rng: Rng): string {
  const affiliate = gLeagueTeams().find((t) => t.affiliateId === nbaTeamId);
  return affiliate?.id ?? rng.pick(gLeagueTeams()).id;
}

export function randomNbaTeam(rng: Rng): string {
  return rng.pick(nbaTeams()).id;
}

/** Crée le contrat correspondant à un choix (fin de la phase de draft ou intersaison de G League). */
export function signContract(state: GameState, rng: Rng, kind: ContractKind): Contract {
  const draft = state.pro.draft;
  const nbaTeam = draft?.teamId ?? randomNbaTeam(rng);
  const base = { startSeason: state.clock.season, kind } as const;
  switch (kind) {
    case 'rookie_scale':
      return {
        ...base,
        teamId: nbaTeam,
        years: 4,
        salary: rookieScale(draft?.pick ?? 30),
        guaranteed: true,
      };
    case 'second_round':
    case 'standard':
    case 'max':
      return {
        ...base,
        teamId: nbaTeam,
        years: 2,
        salary: SALARY.minimum,
        guaranteed: kind === 'standard',
      };
    case 'two_way':
      return { ...base, teamId: nbaTeam, years: 1, salary: SALARY.twoWay, guaranteed: false };
    case 'exhibit_10':
      return { ...base, teamId: nbaTeam, years: 1, salary: SALARY.exhibit10, guaranteed: false };
    case 'ten_day':
      return {
        ...base,
        teamId: nbaTeam,
        years: 1,
        salary: Math.round(SALARY.minimum / 17),
        guaranteed: true,
      };
    case 'g_league':
      return {
        ...base,
        teamId: state.pro.gLeagueTeamId ?? rng.pick(gLeagueTeams()).id,
        years: 1,
        salary: SALARY.gLeague,
        guaranteed: false,
      };
  }
}
