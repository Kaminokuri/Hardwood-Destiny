import { z } from 'zod';
import type { GameState } from '../core/state';
import type { FamilyBackground } from './player';
import { NET_RATE } from '../career/pro/pro';
import { SPONSOR_NET_RATE, sponsorIncome } from '../career/pro/sponsors';
import { convert, type Currency } from '../core/nation';
import type { EuroContractKind } from '../career/europe/europe';

/** Services payés à chaque tour. */
export const SERVICE_IDS = ['trainer', 'tutor', 'physio'] as const;
export const ServiceIdSchema = z.enum(SERVICE_IDS);
export type ServiceId = z.infer<typeof ServiceIdSchema>;

/** Petits boulots possibles. */
export const JobSchema = z.enum(['fast_food', 'gym']);
export type Job = z.infer<typeof JobSchema>;

export const LedgerEntrySchema = z.object({
  turn: z.number().int(),
  /** Clé de libellé (« allowance », « job », « service.trainer », « event »…). */
  label: z.string(),
  amount: z.number().int(),
});
export type LedgerEntry = z.infer<typeof LedgerEntrySchema>;

export const FinancesSchema = z.object({
  /** Argent disponible, dans la monnaie du continent où joue le joueur. */
  cash: z.number().int(),
  /** Monnaie de l'argent disponible et des opérations (absent : dollars). */
  currency: z.enum(['USD', 'EUR']).optional(),
  services: z.array(ServiceIdSchema),
  job: JobSchema.optional(),
  /** Le lycée est payé par une bourse plutôt que par la famille. */
  scholarship: z.boolean(),
  /** Dernières opérations (les plus récentes en dernier). */
  ledger: z.array(LedgerEntrySchema),
  /** Gains cumulés de la carrière (salaires, NIL, sponsors), nets, en dollars. */
  earned: z.number().int().min(0).default(0),
});
export type Finances = z.infer<typeof FinancesSchema>;

/** Argent de départ et argent de poche par tour selon le milieu familial. */
const START_CASH: Record<FamilyBackground, number> = { modest: 200, middle: 800, wealthy: 4000 };
const ALLOWANCE: Record<FamilyBackground, number> = { modest: 40, middle: 150, wealthy: 500 };
/** Ce que la famille peut consacrer chaque année aux frais de scolarité. */
export const TUITION_CAPACITY: Record<FamilyBackground, number> = {
  modest: 3000,
  middle: 12000,
  wealthy: 80000,
};

export const SERVICE_COST: Record<ServiceId, number> = { trainer: 250, tutor: 120, physio: 150 };
export const JOB_INCOME: Record<Job, number> = { fast_food: 220, gym: 130 };
/** Fatigue ajoutée à chaque tour par le petit boulot. */
export const JOB_FATIGUE: Record<Job, number> = { fast_food: 5, gym: 2 };

/** Effets des services et du petit boulot. */
export const TRAINER_PROGRESS = 1.12;
export const JOB_PROGRESS: Record<Job, number> = { fast_food: 0.92, gym: 0.98 };
export const TUTOR_GPA = 0.03;
export const PHYSIO_RECOVERY = 4;

/** Tours par année scolaire : les frais annuels sont répartis sur chaque tour. */
/** Tours par an par défaut (le calendrier de chaque phase peut en compter moins). */
export const DEFAULT_TURNS_PER_YEAR = 10;
const LEDGER_SIZE = 40;

export function initialFinances(
  background: FamilyBackground,
  currency: Currency = 'USD',
): Finances {
  // Montants de la vie courante (argent de poche, services) : mêmes valeurs en euros et en dollars.
  return {
    cash: START_CASH[background],
    ...(currency === 'EUR' ? { currency } : {}),
    services: [],
    scholarship: false,
    ledger: [],
    earned: 0,
  };
}

/** Monnaie des montants des finances. */
export const currencyOf = (finances: Finances): Currency => finances.currency ?? 'USD';

/**
 * Changement de continent : l'argent et l'historique des opérations sont convertis dans la
 * nouvelle monnaie (les gains de carrière restent comptés en dollars).
 */
export function switchCurrency(finances: Finances, to: Currency): void {
  const from = currencyOf(finances);
  if (from === to) return;
  finances.cash = convert(finances.cash, from, to);
  for (const entry of finances.ledger) entry.amount = convert(entry.amount, from, to);
  if (to === 'USD') delete finances.currency;
  else finances.currency = to;
}

export function record(finances: Finances, turn: number, label: string, amount: number): void {
  if (amount === 0) return;
  finances.cash += amount;
  if (amount > 0 && EARNINGS.has(label))
    finances.earned += convert(amount, currencyOf(finances), 'USD');
  finances.ledger.push({ turn, label, amount });
  if (finances.ledger.length > LEDGER_SIZE)
    finances.ledger.splice(0, finances.ledger.length - LEDGER_SIZE);
}

/** Part des frais de scolarité payée par la famille à chaque tour (déduite de l'argent de poche). */
export function tuitionShare(state: GameState, turnsPerYear = DEFAULT_TURNS_PER_YEAR): number {
  if (!state.school || state.finances.scholarship) return 0;
  return Math.round(state.school.tuition / turnsPerYear);
}

/**
 * Flux d'argent d'un tour : argent de poche (moins les frais de scolarité), petit boulot, services.
 * Un service qu'on ne peut plus payer est résilié. Renvoie le solde du tour et les services résiliés.
 */
export function cashFlow(
  state: GameState,
  turn: number,
  /** Tours de l'année dans la phase en cours : les montants annuels sont répartis dessus. */
  turnsPerYear = DEFAULT_TURNS_PER_YEAR,
): { delta: number; cancelled: ServiceId[] } {
  const f = state.finances;
  const before = f.cash;
  const background = state.player.identity.background;
  // L'argent de poche s'arrête à la sortie du lycée ; le petit boulot, à l'arrivée chez les pros.
  if (state.phase === 'high_school' || state.phase === 'fr_youth') {
    record(
      f,
      turn,
      'allowance',
      Math.max(0, ALLOWANCE[background] - tuitionShare(state, turnsPerYear)),
    );
  }
  // Petit boulot : lycée, université, jeunes et seniors amateurs en Europe.
  const working = ['high_school', 'ncaa', 'fr_youth', 'euro_pro'].includes(state.phase);
  if (f.job && working) {
    record(f, turn, `job.${f.job}`, JOB_INCOME[f.job]);
  }
  if (state.phase === 'ncaa') {
    record(f, turn, 'nil', nilIncome(state));
    record(f, turn, 'revenue_share', revenueShare(state));
  }
  // Salaire professionnel, net d'impôts et de commission d'agent, réparti sur les tours de l'année.
  const contract = state.pro.contract;
  if (contract && (state.phase === 'g_league' || state.phase === 'nba')) {
    record(
      f,
      turn,
      'salary',
      Math.round((contract.salary * NET_RATE[contract.kind]) / turnsPerYear),
    );
  }
  // Europe : salaire du contrat (indemnité d'aspirant ou de stagiaire, salaire pro), en euros.
  const euro = state.europe?.contract;
  if (euro && (state.phase === 'fr_youth' || state.phase === 'euro_pro')) {
    record(f, turn, 'salary', Math.round((euro.salary * EURO_NET_RATE[euro.kind]) / turnsPerYear));
  }
  if (state.phase === 'nba' || state.phase === 'euro_pro') {
    // Sponsors : contrats de marques, et royalties d'un modèle signature.
    const income = sponsorIncome(state);
    record(f, turn, 'sponsors', Math.round((income.contracts * SPONSOR_NET_RATE) / turnsPerYear));
    record(f, turn, 'royalties', Math.round((income.royalties * SPONSOR_NET_RATE) / turnsPerYear));
  }
  if (state.phase === 'nba') {
    // Train de vie : maison, voitures, entourage… selon le style de vie du joueur.
    const net = contract ? (contract.salary * NET_RATE[contract.kind]) / turnsPerYear : 0;
    const spending = Math.min(
      f.cash,
      Math.round(net * LIFESTYLE_SPENDING[state.player.identity.lifestyle]),
    );
    record(f, turn, 'lifestyle', -spending);
  }
  const cancelled: ServiceId[] = [];
  for (const service of [...f.services]) {
    if (f.cash >= SERVICE_COST[service]) {
      record(f, turn, `service.${service}`, -SERVICE_COST[service]);
    } else {
      f.services = f.services.filter((s) => s !== service);
      cancelled.push(service);
    }
  }
  return { delta: f.cash - before, cancelled };
}

/** Part du salaire européen qui reste après charges, impôts et commission d'agent. */
export const EURO_NET_RATE: Record<EuroContractKind, number> = {
  amateur: 1,
  aspirant: 1,
  stagiaire: 0.78,
  pro: 0.55,
};

/** Revenus comptés dans les gains de carrière. */
const EARNINGS = new Set(['salary', 'ten_day', 'nil', 'revenue_share', 'sponsors', 'royalties']);

/** Part du salaire net dépensée en train de vie, selon le style de vie. */
export const LIFESTYLE_SPENDING: Record<GameState['player']['identity']['lifestyle'], number> = {
  gym_rat: 0.3,
  student: 0.25,
  streetballer: 0.45,
  carefree: 0.6,
  showman: 0.75,
};

/**
 * NIL universitaire, par mois : croît fortement avec la réputation, amplifié par l'exposition du
 * programme (≈ 300 $ pour un inconnu, plusieurs milliers pour une star nationale).
 */
export function nilIncome(state: GameState): number {
  const exposure = 0.6 + (state.college?.profile.exposure ?? 40) / 100;
  return Math.round((20 * 1.055 ** state.status.reputation * exposure) / 10) * 10;
}

/** Partage de revenus versé par l'université (depuis 2025), selon son niveau et le rôle du joueur. */
const REVENUE_SHARE: Record<string, Record<string, number>> = {
  power: { star: 6000, starter: 3000, rotation: 1200, bench: 400 },
  mid_major: { star: 2000, starter: 1000, rotation: 400, bench: 150 },
};

export function revenueShare(state: GameState): number {
  const tier = state.college?.tier ?? '';
  const role = state.season?.role ?? 'bench';
  return REVENUE_SHARE[tier]?.[role] ?? 0;
}

/** Multiplicateur de progression lié à l'argent (préparateur, petit boulot). */
export function moneyProgressMultiplier(finances: Finances): number {
  const trainer = finances.services.includes('trainer') ? TRAINER_PROGRESS : 1;
  const job = finances.job ? JOB_PROGRESS[finances.job] : 1;
  return trainer * job;
}
