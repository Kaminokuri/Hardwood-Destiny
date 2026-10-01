import { z } from 'zod';
import type { GameState } from '../core/state';
import type { FamilyBackground } from './player';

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
  /** Argent disponible (USD). */
  cash: z.number().int(),
  services: z.array(ServiceIdSchema),
  job: JobSchema.optional(),
  /** Le lycée est payé par une bourse plutôt que par la famille. */
  scholarship: z.boolean(),
  /** Dernières opérations (les plus récentes en dernier). */
  ledger: z.array(LedgerEntrySchema),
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
const TURNS_PER_YEAR = 10;
const LEDGER_SIZE = 40;

export function initialFinances(background: FamilyBackground): Finances {
  return { cash: START_CASH[background], services: [], scholarship: false, ledger: [] };
}

export function record(finances: Finances, turn: number, label: string, amount: number): void {
  if (amount === 0) return;
  finances.cash += amount;
  finances.ledger.push({ turn, label, amount });
  if (finances.ledger.length > LEDGER_SIZE)
    finances.ledger.splice(0, finances.ledger.length - LEDGER_SIZE);
}

/** Part des frais de scolarité payée par la famille à chaque tour (déduite de l'argent de poche). */
export function tuitionShare(state: GameState): number {
  if (!state.school || state.finances.scholarship) return 0;
  return Math.round(state.school.tuition / TURNS_PER_YEAR);
}

/**
 * Flux d'argent d'un tour : argent de poche (moins les frais de scolarité), petit boulot, services.
 * Un service qu'on ne peut plus payer est résilié. Renvoie le solde du tour et les services résiliés.
 */
export function cashFlow(
  state: GameState,
  turn: number,
): { delta: number; cancelled: ServiceId[] } {
  const f = state.finances;
  const before = f.cash;
  const background = state.player.identity.background;
  record(f, turn, 'allowance', Math.max(0, ALLOWANCE[background] - tuitionShare(state)));
  if (f.job) record(f, turn, `job.${f.job}`, JOB_INCOME[f.job]);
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

/** Multiplicateur de progression lié à l'argent (préparateur, petit boulot). */
export function moneyProgressMultiplier(finances: Finances): number {
  const trainer = finances.services.includes('trainer') ? TRAINER_PROGRESS : 1;
  const job = finances.job ? JOB_PROGRESS[finances.job] : 1;
  return trainer * job;
}
