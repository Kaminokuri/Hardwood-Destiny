import { balance } from '@hd/data';
import type { Change, GameState } from '../core/state';
import { applyGpa } from '../player/academics';
import { clampRating } from '../player/attributes';
import { record as recordMoney } from '../player/finances';
import type { Rng } from '../core/rng';
import type { Effect } from './schema';

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

/**
 * Forme physique et mentale au moment d'un choix : un joueur épuisé progresse nettement moins,
 * un joueur démoralisé aussi.
 */
export function conditionFactor(state: GameState): number {
  const { fatigue, morale } = state.status;
  const body = fatigue >= 80 ? 0.6 : fatigue >= 65 ? 0.85 : 1;
  const mind = morale < 25 ? 0.7 : 1;
  return body * mind;
}

/** Fatigue au-delà de laquelle forcer encore expose à une blessure. */
export const EXHAUSTION = 75;

/**
 * Applique des effets à l'état (modifié en place : l'appelant travaille sur une copie).
 * Renvoie les variations réellement appliquées, après bornage. Pour un choix du joueur (`rng`
 * fourni), les progressions dépendent de sa forme du moment et varient un peu.
 */
export function applyEffects(
  state: GameState,
  effects: readonly Effect[],
  rng?: Rng,
  /** Événement à l'origine des effets : raison des mouvements d'argent dans l'historique. */
  source?: string,
): Change[] {
  const condition = rng ? conditionFactor(state) : 1;
  const changes: Change[] = [];
  const record = (kind: Change['kind'], id: string, delta: number) => {
    if (delta === 0) return;
    const existing = changes.find((c) => c.kind === kind && c.id === id);
    if (existing) existing.delta += delta;
    else changes.push({ kind, id, delta });
  };

  for (const effect of effects) {
    if ('attribute' in effect) {
      // Les choix pèsent plus ou moins sur la progression selon le réglage d'équilibre.
      const before = state.player.attributes[effect.attribute];
      const scale = effect.delta > 0 && rng ? condition * (0.75 + rng.float() * 0.5) : 1;
      const after = clampRating(
        before + Math.round(effect.delta * balance.progression.choiceImpact * scale),
      );
      state.player.attributes[effect.attribute] = after;
      record('attribute', effect.attribute, after - before);
      // Le potentiel se construit : chaque progression choisie repousse un peu le plafond du joueur.
      if (after > before) {
        const hidden = state.player.hidden;
        hidden.potential = Math.min(
          balance.progression.potentialMax,
          hidden.potential + (after - before) * balance.progression.potentialFromChoices,
        );
      }
    } else if ('status' in effect) {
      const before = state.status[effect.status];
      const after = clamp(before + effect.delta, 0, 100);
      state.status[effect.status] = after;
      record('status', effect.status, after - before);
    } else if ('relation' in effect) {
      const before = state.relations[effect.relation];
      const after = clamp(before + effect.delta, -100, 100);
      state.relations[effect.relation] = after;
      record('relation', effect.relation, after - before);
    } else if ('setFlag' in effect) {
      if (!state.flags.includes(effect.setFlag)) state.flags.push(effect.setFlag);
    } else if ('clearFlag' in effect) {
      state.flags = state.flags.filter((f) => f !== effect.clearFlag);
    } else if ('money' in effect) {
      // Une perte (pari raté, amende) ne peut pas prendre plus que ce que le joueur possède.
      const amount = Math.max(effect.money, -Math.max(0, state.finances.cash));
      recordMoney(
        state.finances,
        state.clock.turnNumber + 1,
        source ? `${effect.money >= 0 ? 'gain' : 'loss'}:${source}` : 'event',
        amount,
      );
    } else if ('subscribe' in effect) {
      if (!state.finances.services.includes(effect.subscribe))
        state.finances.services.push(effect.subscribe);
    } else if ('unsubscribe' in effect) {
      state.finances.services =
        effect.unsubscribe === 'all'
          ? []
          : state.finances.services.filter((s) => s !== effect.unsubscribe);
    } else if ('setJob' in effect) {
      if (effect.setJob === 'none') delete state.finances.job;
      else state.finances.job = effect.setJob;
    } else if ('callUp' in effect) {
      // Contrat de 10 jours : environ 1/17e du salaire minimum, net d'impôts.
      state.pro.callUps += 1;
      recordMoney(state.finances, state.clock.turnNumber + 1, 'ten_day', 45_000);
    } else if ('image' in effect) {
      const before = state.sponsors.image;
      state.sponsors.image = clamp(before + effect.image, 0, 100);
      record('status', 'image', state.sponsors.image - before);
    } else if ('award' in effect) {
      // Inscrite au bilan de la saison en cours (ou de la dernière saison jouée) : palmarès.
      const target = state.season ?? state.career.seasons.at(-1);
      if (target && !(target.awards ?? []).includes(effect.award)) {
        target.awards = [...(target.awards ?? []), effect.award];
      }
      if (!state.flags.includes(`award_${effect.award}`)) state.flags.push(`award_${effect.award}`);
    } else if ('draftStock' in effect) {
      state.pro.draftStock += effect.draftStock;
    } else if ('setFocus' in effect) {
      state.academics.focus = effect.setFocus;
    } else if ('gpa' in effect) {
      applyGpa(state.academics, effect.gpa);
    } else if ('followUp' in effect) {
      state.story.queue.push({
        eventId: effect.followUp,
        dueTurn: state.clock.turnNumber + effect.inTurns,
        ...(source ? { from: source } : {}),
      });
    }
    // Les effets de match (gameResult, gameStat) et les transferts sont appliqués par le tour de jeu.
  }
  return changes.filter((c) => c.delta !== 0);
}
