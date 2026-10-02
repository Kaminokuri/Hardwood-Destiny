import { SponsorCategorySchema, brands, teams, type Brand } from '@hd/data';
import { z } from 'zod';
import type { Rng } from '../core/rng';
import { seasonStartYear } from '../core/season';
import type { GameState } from '../core/state';
import type { Check } from '../events/schema';

/** Obligations d'un contrat : séances photo, tournages, apparitions. */
export const ObligationsSchema = z.enum(['light', 'standard', 'heavy']);
export type Obligations = z.infer<typeof ObligationsSchema>;

export const SponsorContractSchema = z.object({
  brandId: z.string(),
  category: SponsorCategorySchema,
  startSeason: z.string(),
  years: z.number().int().min(1),
  /** Montant annuel brut (USD). */
  annual: z.number().int().min(0),
  obligations: ObligationsSchema,
  /** Modèle signature (chaussures à son nom). */
  signature: z.boolean(),
});
export type SponsorContract = z.infer<typeof SponsorContractSchema>;

export const SponsorOfferSchema = z.object({
  id: z.enum(['a', 'b', 'c', 'd']),
  contract: SponsorContractSchema.optional(),
  /** Faire monter les enchères sur la meilleure offre. */
  negotiate: z.boolean().optional(),
});
export type SponsorOffer = z.infer<typeof SponsorOfferSchema>;

export const SponsorsStateSchema = z.object({
  contracts: z.array(SponsorContractSchema),
  /** Image auprès des marques (0-100) : les scandales la font chuter. */
  image: z.number().min(0).max(100),
  signatureShoe: z.object({ brandId: z.string(), season: z.string() }).optional(),
  /** Contrats rompus par les marques (clauses morales). */
  dropped: z.number().int().min(0),
});
export type SponsorsState = z.infer<typeof SponsorsStateSchema>;

export const INITIAL_SPONSORS: SponsorsState = { contracts: [], image: 65, dropped: 0 };

/** Image « neutre » vers laquelle revient l'image avec le temps. */
const IMAGE_REST = 65;
/** Sous ce seuil, les marques invoquent leur clause morale. */
export const SCANDAL_IMAGE = 30;
/** Part des revenus de sponsoring qui reste après impôts et commission. */
export const SPONSOR_NET_RATE = 0.6;

/** Test de négociation : sang-froid et leadership face aux marques. */
export const NEGOTIATION_CHECK: Check = {
  attributes: { composure: 1, leadership: 1 },
  difficulty: 68,
};
/** Hausse obtenue par une négociation réussie. */
export const NEGOTIATION_RAISE = 1.3;

const ROLE_APPEAL: Record<string, number> = { star: 30, starter: 18, rotation: 8, bench: 2 };
const AWARD_APPEAL: Record<string, number> = {
  mvp: 15,
  all_star: 10,
  all_nba: 8,
  champion: 6,
  finals_mvp: 6,
  roy: 6,
  dpoy: 4,
  sixth_man: 3,
};

/**
 * Popularité auprès des marques (0-100) : réputation, rôle, distinctions de la dernière saison,
 * taille du marché de l'équipe et image. Un remplaçant inconnu n'intéresse personne.
 */
export function appeal(state: GameState): number {
  if (state.phase !== 'nba') return 0;
  const last = state.career.seasons.filter((s) => s.phase === 'nba').at(-1);
  const role = state.season?.role ?? last?.role ?? 'bench';
  const awards = Math.min(
    25,
    (last?.awards ?? []).reduce((sum, a) => sum + (AWARD_APPEAL[a] ?? 0), 0),
  );
  const team = teams.find((t) => t.id === state.pro.contract?.teamId);
  const market = ((team?.market ?? 1) - 1) * 3;
  const showman = state.player.identity.lifestyle === 'showman' ? 4 : 0;
  const image = (state.sponsors.image - IMAGE_REST) / 4;
  const value =
    state.status.reputation * 0.4 + (ROLE_APPEAL[role] ?? 0) + awards + market + showman + image;
  return Math.round(Math.max(0, Math.min(100, value)));
}

/** Contrats en cours pour une saison donnée. */
export function activeContracts(state: GameState, season = state.clock.season): SponsorContract[] {
  const year = seasonStartYear(season);
  return state.sponsors.contracts.filter((c) => {
    const start = seasonStartYear(c.startSeason);
    return year >= start && year < start + c.years;
  });
}

/** Contrats signés et pas encore terminés (y compris ceux qui commencent la saison prochaine). */
function ongoingContracts(state: GameState): SponsorContract[] {
  const year = seasonStartYear(state.clock.season);
  return state.sponsors.contracts.filter((c) => seasonStartYear(c.startSeason) + c.years > year);
}

/** Marques intéressées : catégorie libre et popularité suffisante. */
export function interestedBrands(state: GameState): Brand[] {
  const taken = new Set(ongoingContracts(state).map((c) => c.category));
  const value = appeal(state);
  return brands.filter((b) => !taken.has(b.category) && value >= b.minAppeal);
}

export function hasSponsorInterest(state: GameState): boolean {
  return interestedBrands(state).length > 0;
}

const OBLIGATION_PAY: Record<Obligations, number> = { light: 0.8, standard: 1, heavy: 1.3 };
/** Fatigue ajoutée chaque tour par les obligations. */
export const OBLIGATION_FATIGUE: Record<Obligations, number> = { light: 0, standard: 1, heavy: 2 };

const round10k = (n: number) => Math.round(n / 10_000) * 10_000;

/** Prix du marché d'un contrat (annuel) selon la popularité : ≈ 2 M$ à 80, ≈ 20 M$ à 100. */
export function sponsorValue(appealValue: number, brand: Brand): number {
  return 40_000 * Math.exp((appealValue - 40) / 10) * brand.payFactor;
}

/**
 * Offres des marques : jusqu'à trois marques intéressées (les chaussures d'abord), et la
 * possibilité de faire monter les enchères. Un joueur très populaire peut décrocher un modèle signature.
 */
export function sponsorOffers(state: GameState, rng: Rng, startSeason: string): SponsorOffer[] {
  const value = appeal(state);
  const pool = interestedBrands(state).map((brand) => ({
    value: brand,
    weight: (brand.category === 'shoes' ? 3 : 1) * (brand.tier === 'elite' ? 1.5 : 1),
  }));
  const picked: Brand[] = [];
  while (picked.length < 3 && pool.length > 0) {
    const brand = rng.weighted(pool);
    picked.push(brand);
    pool.splice(
      pool.findIndex((p) => p.value === brand),
      1,
    );
  }
  const ids = ['a', 'b', 'c', 'd'] as const;
  const offers: SponsorOffer[] = picked.map((brand, i) => {
    const obligations = rng.weighted([
      { value: 'light' as const, weight: 1 },
      { value: 'standard' as const, weight: 2 },
      { value: 'heavy' as const, weight: 1 },
    ]);
    const signature =
      brand.signature &&
      brand.category === 'shoes' &&
      value >= 88 &&
      state.sponsors.signatureShoe === undefined;
    const annual = sponsorValue(value, brand) * OBLIGATION_PAY[obligations] * (signature ? 1.6 : 1);
    return {
      id: ids[i]!,
      contract: {
        brandId: brand.id,
        category: brand.category,
        startSeason,
        years: brand.tier === 'elite' ? rng.int(3, 5) : rng.int(2, 4),
        annual: Math.max(10_000, round10k(annual)),
        obligations,
        signature,
      },
    };
  });
  if (offers.length > 0) offers.push({ id: ids[offers.length]!, negotiate: true });
  return offers;
}

/** Meilleure offre (pour une négociation). */
export function bestOffer(offers: readonly SponsorOffer[]): SponsorContract | undefined {
  return offers
    .map((o) => o.contract)
    .filter((c): c is SponsorContract => c !== undefined)
    .sort((a, b) => b.annual - a.annual)[0];
}

/** Signe un contrat ; un modèle signature marque la carrière. */
export function signSponsor(state: GameState, contract: SponsorContract): void {
  state.sponsors.contracts.push(contract);
  if (contract.signature) {
    state.sponsors.signatureShoe = { brandId: contract.brandId, season: state.clock.season };
    if (!state.flags.includes('signature_shoe')) state.flags.push('signature_shoe');
  }
  syncSponsorFlags(state);
}

/** Revenus annuels bruts des contrats en cours, et royalties d'un modèle signature. */
export function sponsorIncome(state: GameState): { contracts: number; royalties: number } {
  const active = activeContracts(state);
  const contracts = active.reduce((sum, c) => sum + c.annual, 0);
  const signature = active.find((c) => c.signature);
  // Les ventes du modèle signature suivent la popularité du joueur.
  const royalties = signature ? (signature.annual * Math.max(0, appeal(state) - 70)) / 30 : 0;
  return { contracts, royalties };
}

export function obligationsFatigue(state: GameState): number {
  return activeContracts(state).reduce((sum, c) => sum + OBLIGATION_FATIGUE[c.obligations], 0);
}

/** Drapeaux lus par les événements : sous contrat, intérêt des marques. */
export function syncSponsorFlags(state: GameState): void {
  const ongoing = ongoingContracts(state);
  state.flags = state.flags.filter((f) => f !== 'sponsored' && f !== 'shoe_deal');
  if (ongoing.length > 0) state.flags.push('sponsored');
  if (ongoing.some((c) => c.category === 'shoes')) state.flags.push('shoe_deal');
}

/** L'intérêt des marques retombe si plus aucune ne veut du joueur (image, rôle, catégories prises). */
export function refreshSponsorInterest(state: GameState): void {
  if (state.flags.includes('sponsor_interest') && !hasSponsorInterest(state)) {
    state.flags = state.flags.filter((f) => f !== 'sponsor_interest');
  }
}

export function markSponsorInterest(state: GameState): void {
  if (hasSponsorInterest(state) && !state.flags.includes('sponsor_interest')) {
    state.flags.push('sponsor_interest');
  }
}

/** L'image revient lentement vers la normale. */
export function driftImage(state: GameState): void {
  const { image } = state.sponsors;
  if (image < IMAGE_REST) state.sponsors.image = image + 1;
  else if (image > IMAGE_REST) state.sponsors.image = image - 1;
}

/**
 * Clause morale : sous le seuil, une marque rompt son contrat (les marques « classiques » d'abord,
 * le modèle signature en dernier recours). Renvoie la marque partie.
 */
export function scandalDrop(state: GameState, rng: Rng): string | undefined {
  if (state.sponsors.image >= SCANDAL_IMAGE) return undefined;
  const ongoing = ongoingContracts(state).filter(
    (c) => !c.signature || state.sponsors.image < SCANDAL_IMAGE / 2,
  );
  if (ongoing.length === 0) return undefined;
  const style = (c: SponsorContract) => brands.find((b) => b.id === c.brandId)?.style;
  const classic = ongoing.filter((c) => style(c) === 'classic');
  const dropped = rng.pick(classic.length > 0 ? classic : ongoing);
  state.sponsors.contracts = state.sponsors.contracts.filter((c) => c !== dropped);
  state.sponsors.dropped += 1;
  syncSponsorFlags(state);
  return dropped.brandId;
}

/** Revalorisation du principal contrat en cours (le plus gros). */
export function raiseMainContract(state: GameState, share: number): SponsorContract | undefined {
  const main = ongoingContracts(state).sort((a, b) => b.annual - a.annual)[0];
  if (main) main.annual = round10k(main.annual * (1 + share));
  return main;
}

/**
 * Changement d'équipementier : une marque rivale reprend le contrat de chaussures (mieux payé),
 * le joueur paie une indemnité de rupture. Renvoie le nouveau contrat et l'indemnité.
 */
export function switchShoeBrand(
  state: GameState,
  rng: Rng,
): { contract: SponsorContract; penalty: number } | undefined {
  const current = ongoingContracts(state).find((c) => c.category === 'shoes');
  if (!current) return undefined;
  const rivals = brands.filter((b) => b.category === 'shoes' && b.id !== current.brandId);
  if (rivals.length === 0) return undefined;
  const brand = rng.pick(rivals);
  const contract: SponsorContract = {
    ...current,
    brandId: brand.id,
    startSeason: state.clock.season,
    years: rng.int(3, 5),
    annual: round10k(current.annual * 1.5),
    signature: current.signature && brand.signature,
  };
  state.sponsors.contracts = state.sponsors.contracts.filter((c) => c !== current);
  state.sponsors.contracts.push(contract);
  if (contract.signature) {
    state.sponsors.signatureShoe = { brandId: brand.id, season: state.clock.season };
  }
  return { contract, penalty: round10k(current.annual * 0.5) };
}

/** Fin de carrière : les contrats s'arrêtent (ils restent dans l'historique de la carrière). */
export function endSponsorships(state: GameState): void {
  state.flags = state.flags.filter(
    (f) => f !== 'sponsored' && f !== 'shoe_deal' && f !== 'sponsor_interest',
  );
}
