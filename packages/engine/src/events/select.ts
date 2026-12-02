import type { GameState } from '../core/state';
import type { Rng } from '../core/rng';
import { matches } from './conditions';
import { MOMENT_NOW } from '../season/moment';
import { hasSponsorInterest } from '../career/pro/sponsors';
import { temperamentAffinity, temperamentOf } from '../player/personality';
import { currentStep } from './context';
import type { ContentPack, GameEvent } from './schema';

const RARITY_FACTOR: Record<GameEvent['rarity'], number> = {
  common: 1,
  uncommon: 0.5,
  rare: 0.2,
  legendary: 0.05,
};

function isAvailable(
  event: GameEvent,
  state: GameState,
  content: ContentPack,
  ignoreCooldown = false,
): boolean {
  const step = currentStep(state, content);
  if (!step) return false;
  const phases = Array.isArray(event.phase) ? event.phase : [event.phase];
  if (!phases.includes(step.phase)) return false;
  const seen = state.story.seen[event.id];
  if (event.once && seen) return false;
  // Offres de marques : seulement si une marque s'intéresse encore au joueur (l'intérêt noté en fin
  // de saison peut être retombé, ou la catégorie déjà prise entre-temps).
  if (event.dynamic === 'sponsor_offer' && !hasSponsorInterest(state)) return false;
  if (!ignoreCooldown && seen && state.clock.turnNumber - seen.lastTurn < event.cooldown)
    return false;
  return matches(event.when, state, step);
}

/**
 * Au-delà de ce poids, un événement est une décision de calendrier incontournable (choix du lycée,
 * draft, carrefour des 15 ans…) : il passe avant les suites programmées, qui attendent le tour suivant.
 */
const CRITICAL_WEIGHT = 10_000;

/** À partir de ce poids, un événement est une vraie décision (offres, draft, sélection, contrat…). */
const DECISION_WEIGHT = 3_000;

/**
 * Un événement incontournable attend encore dans la phase en cours. Ceux déjà joués pendant la
 * phase (les `recent` derniers choix) ne la prolongent pas.
 */
export function hasCriticalEvent(state: GameState, content: ContentPack, recent = 1): boolean {
  return content.events.some((e) => {
    const seen = state.story.seen[e.id];
    if (seen && state.clock.turnNumber - seen.lastTurn <= recent) return false;
    return !e.followUpOnly && e.weight >= CRITICAL_WEIGHT && isAvailable(e, state, content);
  });
}

/** Une vraie décision se présente (une intersaison sans décision est sautée). */
export function hasDecision(state: GameState, content: ContentPack): boolean {
  return content.events.some(
    (e) => !e.followUpOnly && e.weight >= DECISION_WEIGHT && isAvailable(e, state, content),
  );
}

/**
 * Choisit le prochain événement : d'abord les décisions de calendrier, puis les suites programmées
 * arrivées à échéance, sinon un tirage pondéré (poids × rareté, pénalisé par le nombre d'apparitions).
 */
export function selectEvent(
  state: GameState,
  content: ContentPack,
  rng: Rng,
): GameEvent | undefined {
  const byId = new Map(content.events.map((e) => [e.id, e]));

  const critical = content.events.filter(
    (e) => !e.followUpOnly && e.weight >= CRITICAL_WEIGHT && isAvailable(e, state, content),
  );
  if (critical.length > 0) {
    // La nature du joueur (2.14) se choisit avant toute autre décision.
    const nature = critical.find((e) => e.dynamic === 'nature');
    if (nature) return nature;
    return rng.weighted(
      critical.map((event) => ({ value: event, weight: selectionWeight(event, state) })),
    );
  }

  const due = state.story.queue
    .filter((q) => q.dueTurn <= state.clock.turnNumber)
    .sort((a, b) => a.dueTurn - b.dueTurn)
    .map((q) => byId.get(q.eventId))
    .find((e): e is GameEvent => e !== undefined && isAvailable(e, state, content));
  if (due) return due;

  // Les moments décisifs ne sortent que par leur propre tirage (selectMoment).
  let pool = content.events.filter(
    (e) => !e.followUpOnly && !e.moment && isAvailable(e, state, content),
  );
  if (pool.length === 0) {
    // Filet de sécurité : plutôt que de bloquer la carrière, on accepte un événement récurrent
    // dont le délai de réapparition n'est pas écoulé (le moins récent en priorité).
    pool = content.events
      .filter((e) => !e.followUpOnly && !e.moment && isAvailable(e, state, content, true))
      .sort(
        (a, b) =>
          (state.story.seen[a.id]?.lastTurn ?? -1) - (state.story.seen[b.id]?.lastTurn ?? -1),
      )
      .slice(0, 1);
  }
  if (pool.length === 0) return undefined;
  return rng.weighted(
    pool.map((event) => ({ value: event, weight: selectionWeight(event, state) })),
  );
}

/** Au-delà de ce poids, un événement est structurel (décision de calendrier : draft, free agency…). */
const STRUCTURAL_WEIGHT = 500;

/**
 * Poids de tirage. Les événements structurels gardent une simple pénalité d'usure. Les événements
 * narratifs sont pénalisés plus fortement à chaque apparition, davantage s'ils sont récents, et
 * selon leur fréquence dans les carrières précédentes du joueur (mémoire du profil).
 */
export function selectionWeight(event: GameEvent, state: GameState): number {
  const base = event.weight * RARITY_FACTOR[event.rarity];
  const seen = state.story.seen[event.id];
  const count = seen?.count ?? 0;
  if (event.weight >= STRUCTURAL_WEIGHT) return base / (1 + count);
  let weight = base / (1 + count) ** 1.6;
  if (seen && state.clock.turnNumber - seen.lastTurn < Math.max(8, event.cooldown * 2))
    weight *= 0.3;
  const familiarity = state.story.familiarity?.[event.id] ?? 0;
  // Le tempérament colore la carrière : les situations qui lui ressemblent reviennent plus souvent.
  weight *= temperamentAffinity(event, temperamentOf(state.personality));
  return weight / (1 + 1.2 * familiarity);
}

/**
 * Moment décisif de la saison (2.8) : en saison régulière (le plus souvent) ou en playoffs, quand
 * aucun événement incontournable n'attend. Le premier tirage de la saison régulière décide s'il
 * tombe tout de suite ou s'il est repoussé aux playoffs. Modifie l'état de la saison.
 */
export function selectMoment(
  state: GameState,
  content: ContentPack,
  rng: Rng,
): GameEvent | undefined {
  const season = state.season;
  const step = currentStep(state, content);
  if (!season || !step || !season.moment || season.moment === 'done') return undefined;
  if (step.stage !== 'regular_season' && step.stage !== 'postseason') return undefined;
  if (state.clock.extra || state.clock.turnInStep >= step.turns) return undefined;
  const critical = content.events.some(
    (e) => !e.followUpOnly && e.weight >= CRITICAL_WEIGHT && isAvailable(e, state, content),
  );
  if (critical) return undefined;
  // En playoffs, seulement si l'équipe y est encore.
  if (step.stage === 'postseason') {
    const inPlayoffs =
      (state.flags.includes('playoffs_qualified') || state.flags.includes('march_madness')) &&
      !state.flags.includes('playoffs_out') &&
      !state.flags.includes('playoffs_over');
    if (!inPlayoffs) {
      season.moment = 'done';
      return undefined;
    }
  }
  if (step.stage === 'regular_season') {
    if (season.moment === 'later') return undefined;
    if (!rng.chance(MOMENT_NOW)) {
      season.moment = 'later';
      return undefined;
    }
  }
  const pool = content.events.filter((e) => e.moment && isAvailable(e, state, content));
  if (pool.length === 0) {
    season.moment = step.stage === 'postseason' ? 'done' : 'later';
    return undefined;
  }
  return rng.weighted(
    pool.map((event) => ({ value: event, weight: selectionWeight(event, state) })),
  );
}
