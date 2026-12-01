import { SponsorCategorySchema, balance, brands, teams, type Brand } from '@hd/data';
import { traitSponsorFactor } from '../../player/traits';
import { z } from 'zod';
import { convert, type Currency } from '../../core/nation';
import type { Rng } from '../../core/rng';
import { seasonStartYear } from '../../core/season';
import type { GameState } from '../../core/state';
import type { Check } from '../../events/schema';
import { worldOf } from '../europe/europe';
import { playsEuroPro } from '../europe/europeSeason';

/** Obligations d'un contrat : séances photo, tournages, apparitions. */
export const ObligationsSchema = z.enum(['light', 'standard', 'heavy']);
export type Obligations = z.infer<typeof ObligationsSchema>;

export const SponsorContractSchema = z.object({
  brandId: z.string(),
  category: SponsorCategorySchema,
  startSeason: z.string(),
  years: z.number().int().min(1),
  /** Montant annuel brut, dans la monnaie du contrat. */
  annual: z.number().int().min(0),
  /** Monnaie du contrat : euros pour un contrat signé en Europe (absent = dollars). */
  currency: z.enum(['USD', 'EUR']).optional(),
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

/** Distinctions européennes qui attirent les marques. */
const EURO_AWARD_APPEAL: Record<string, number> = {
  euro_mvp: 12,
  euro_all_star: 6,
  euro_all_league: 6,
  euro_young: 4,
  euro_dpoy: 3,
  euroleague_champion: 10,
  eurocup_champion: 4,
  bcl_champion: 4,
  fiba_europe_cup_champion: 3,
};

/** Exposition selon la ligue (et l'EuroLeague) : la Betclic ÉLITE sert de référence. */
const EURO_LEAGUE_APPEAL: Record<string, number> = { 'fr.elite2': -12, 'fr.nm1': -25 };

/** Plafond de popularité en Europe : les marques d'élite et les modèles signature restent américains. */
const EURO_APPEAL_CAP = 80;

/** Popularité d'un joueur de club pro européen : exposition plus modeste, marques plus accessibles. */
function euroAppeal(state: GameState): number {
  const last = state.career.seasons.filter((s) => s.phase === 'euro_pro').at(-1);
  const role = state.season?.role ?? last?.role ?? 'bench';
  const awards = Math.min(
    20,
    (last?.awards ?? []).reduce((sum, a) => sum + (EURO_AWARD_APPEAL[a] ?? 0), 0) +
      (last?.playoffs.champion ? 6 : 0),
  );
  const league = state.season?.league ?? last?.league ?? '';
  const euroleague = worldOf(state).cups[state.europe!.clubId] === 'euroleague' ? 6 : 0;
  const market = (EURO_LEAGUE_APPEAL[league] ?? (league.startsWith('fr.') ? 0 : 2)) + euroleague;
  const showman = state.player.identity.adolescence === 'good_life' ? 4 : 0;
  const image = (state.sponsors.image - IMAGE_REST) / 4;
  const value =
    state.status.reputation * 0.4 +
    (ROLE_APPEAL[role] ?? 0) +
    awards +
    market +
    showman +
    image +
    balance.economy.euroSponsorAppeal;
  return Math.round(Math.max(0, Math.min(EURO_APPEAL_CAP, value)));
}

/** Les marques suivent les joueurs de NBA et ceux des équipes premières des clubs pros européens. */
function sponsorMarket(state: GameState): 'US' | 'EU' | undefined {
  if (state.phase === 'nba') return 'US';
  return playsEuroPro(state) ? 'EU' : undefined;
}

/**
 * Popularité auprès des marques (0-100) : réputation, rôle, distinctions de la dernière saison,
 * taille du marché de l'équipe et image. Un remplaçant inconnu n'intéresse personne.
 */
export function appeal(state: GameState): number {
  const where = sponsorMarket(state);
  if (where === 'EU') return euroAppeal(state);
  if (where !== 'US') return 0;
  const last = state.career.seasons.filter((s) => s.phase === 'nba').at(-1);
  const role = state.season?.role ?? last?.role ?? 'bench';
  const awards = Math.min(
    25,
    (last?.awards ?? []).reduce((sum, a) => sum + (AWARD_APPEAL[a] ?? 0), 0),
  );
  const team = teams.find((t) => t.id === state.pro.contract?.teamId);
  const market = ((team?.market ?? 1) - 1) * 3;
  const showman = state.player.identity.adolescence === 'good_life' ? 4 : 0;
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
  const market = sponsorMarket(state);
  if (!market) return [];
  const taken = new Set(ongoingContracts(state).map((c) => c.category));
  const value = appeal(state);
  return brands.filter(
    (b) =>
      !taken.has(b.category) && value >= b.minAppeal && (b.markets ?? [market]).includes(market),
  );
}

export function hasSponsorInterest(state: GameState): boolean {
  return interestedBrands(state).length > 0;
}

const OBLIGATION_PAY: Record<Obligations, number> = { light: 0.8, standard: 1, heavy: 1.3 };
/** Fatigue ajoutée chaque tour par les obligations. */
export const OBLIGATION_FATIGUE: Record<Obligations, number> = { light: 0, standard: 1, heavy: 2 };

const round10k = (n: number) => Math.round(n / 10_000) * 10_000;
/** Arrondi d'un montant de contrat : 10 000 $ aux États-Unis, 1 000 € en Europe. */
const roundFor = (n: number, currency: Currency | undefined) =>
  currency === 'EUR' ? Math.round(n / 1_000) * 1_000 : round10k(n);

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
  const europe = sponsorMarket(state) === 'EU';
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
      !europe &&
      brand.signature &&
      brand.category === 'shoes' &&
      value >= 88 &&
      state.sponsors.signatureShoe === undefined;
    const annual =
      sponsorValue(value, brand) *
      OBLIGATION_PAY[obligations] *
      (signature ? 1.6 : 1) *
      (europe ? balance.economy.euroSponsorFactor : 1) *
      traitSponsorFactor(state);
    const years = brand.tier === 'elite' ? rng.int(3, 5) : rng.int(2, 4);
    return {
      id: ids[i]!,
      contract: {
        brandId: brand.id,
        category: brand.category,
        startSeason,
        years: europe ? Math.max(1, years - 1) : years,
        annual: europe
          ? Math.max(2_000, roundFor(annual, 'EUR'))
          : Math.max(10_000, round10k(annual)),
        ...(europe ? { currency: 'EUR' as const } : {}),
        obligations,
        signature,
      },
    };
  });
  if (offers.length > 0) offers.push({ id: ids[offers.length]!, negotiate: true });
  return offers;
}

/** Montant annuel d'un contrat en dollars (pour comparer des contrats de monnaies différentes). */
const annualUsd = (c: SponsorContract) => convert(c.annual, c.currency ?? 'USD', 'USD');

/** Meilleure offre (pour une négociation). */
export function bestOffer(offers: readonly SponsorOffer[]): SponsorContract | undefined {
  return offers
    .map((o) => o.contract)
    .filter((c): c is SponsorContract => c !== undefined)
    .sort((a, b) => annualUsd(b) - annualUsd(a))[0];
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

/**
 * Revenus annuels bruts des contrats en cours, et royalties d'un modèle signature, dans la monnaie
 * actuelle du joueur (un contrat signé en Europe continue d'être versé en NBA, converti).
 */
export function sponsorIncome(state: GameState): { contracts: number; royalties: number } {
  const active = activeContracts(state);
  const to = state.finances.currency ?? 'USD';
  const inCurrency = (c: SponsorContract) => convert(c.annual, c.currency ?? 'USD', to);
  const contracts = active.reduce((sum, c) => sum + inCurrency(c), 0);
  const signature = active.find((c) => c.signature);
  // Les ventes du modèle signature suivent la popularité du joueur.
  const royalties = signature ? (inCurrency(signature) * Math.max(0, appeal(state) - 70)) / 30 : 0;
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
  const main = ongoingContracts(state).sort((a, b) => annualUsd(b) - annualUsd(a))[0];
  if (main) main.annual = roundFor(main.annual * (1 + share), main.currency);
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
    annual: roundFor(current.annual * 1.5, current.currency),
    signature: current.signature && brand.signature,
  };
  state.sponsors.contracts = state.sponsors.contracts.filter((c) => c !== current);
  state.sponsors.contracts.push(contract);
  if (contract.signature) {
    state.sponsors.signatureShoe = { brandId: brand.id, season: state.clock.season };
  }
  // L'indemnité est payée dans la monnaie actuelle du joueur.
  const penalty = convert(
    roundFor(current.annual * 0.5, current.currency),
    current.currency ?? 'USD',
    state.finances.currency ?? 'USD',
  );
  return { contract, penalty };
}

/** Fin de carrière : les contrats s'arrêtent (ils restent dans l'historique de la carrière). */
export function endSponsorships(state: GameState): void {
  state.flags = state.flags.filter(
    (f) => f !== 'sponsored' && f !== 'shoe_deal' && f !== 'sponsor_interest',
  );
}
