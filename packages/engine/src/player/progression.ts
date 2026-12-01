import { STYLE_PROGRESS } from './playStyle';
import type { Change } from '../core/state';
import { balance } from '@hd/data';
import type { Rng } from '../core/rng';
import { ATTRIBUTE_GROUPS, ATTRIBUTE_IDS, clampRating, type AttributeId } from './attributes';
import { overallRating } from './overall';
import type { Player } from './player';

/** Gain moyen par attribut et par tour, à 14-17 ans, pour un joueur « standard ». */
const BASE_GAIN = balance.progression.baseGain;

/** Vitesse de progression selon l'âge (courbe réglable dans le fichier d'équilibre). */
function ageFactor(age: number): number {
  return balance.progression.ageCurve.find((step) => age <= step.maxAge)?.factor ?? 0;
}

const MENTAL = new Set<AttributeId>(ATTRIBUTE_GROUPS.mental);

export interface DevelopmentContext {
  /** Attributs de l'identité de jeu, qui progressent plus vite. */
  focus?: readonly AttributeId[];
  age: number;
  /** Part du temps de jeu (0 à 1). */
  minutesShare: number;
  fatigue: number;
  /** Encadrement du programme × priorité de la saison (1 = neutre). */
  multiplier?: number;
}

/**
 * Progression d'un tour : plus rapide si le joueur est loin de son potentiel, travailleur, jeune,
 * reposé et s'il joue. Modifie le joueur en place et renvoie les gains.
 */
export function develop(player: Player, rng: Rng, ctx: DevelopmentContext): Change[] {
  const overall = overallRating(player.attributes, player.position.primary);
  const gap = Math.min(1.4, Math.max(0, (player.hidden.potential - overall) / 25));
  const work = 0.5 + player.attributes.workEthic / 100;
  const minutes = 0.8 + 0.4 * ctx.minutesShare;
  const rest = ctx.fatigue > 70 ? 0.5 : 1;
  const expected =
    BASE_GAIN * ageFactor(ctx.age) * gap * work * minutes * rest * (ctx.multiplier ?? 1);

  const changes: Change[] = [];
  for (const id of ATTRIBUTE_IDS) {
    if (id === 'workEthic') continue; // le caractère ne progresse que par les choix
    const value = player.attributes[id];
    if (value >= player.hidden.potential + 10) continue;
    // Identité de jeu (2.7) : ses attributs clés progressent plus vite.
    const focus = ctx.focus?.includes(id) ? STYLE_PROGRESS : 1;
    const e = (MENTAL.has(id) ? expected / 2 : expected) * focus;
    const gain = Math.floor(e) + (rng.chance(e - Math.floor(e)) ? 1 : 0);
    if (gain > 0) {
      player.attributes[id] = clampRating(value + gain);
      changes.push({ kind: 'attribute', id, delta: player.attributes[id] - value });
    }
  }
  // Déclin après 30 ans : le physique d'abord, la technique ensuite ; le mental résiste.
  // Un gros travailleur vieillit mieux.
  if (ctx.age >= 30) {
    const years = ctx.age - 29;
    const care = 1.25 - player.attributes.workEthic / 200;
    for (const id of ATTRIBUTE_IDS) {
      if (MENTAL.has(id)) continue;
      const rate = (PHYSICAL.has(id) ? 0.06 : 0.015) * years * care;
      const loss = Math.floor(rate) + (rng.chance(rate - Math.floor(rate)) ? 1 : 0);
      if (loss > 0) {
        const before = player.attributes[id];
        player.attributes[id] = clampRating(before - loss);
        const existing = changes.find((c) => c.id === id);
        if (existing) existing.delta += player.attributes[id] - before;
        else changes.push({ kind: 'attribute', id, delta: player.attributes[id] - before });
      }
    }
  }
  return changes.filter((c) => c.delta !== 0);
}

const PHYSICAL = new Set<AttributeId>(['speed', 'acceleration', 'vertical', 'stamina', 'dunk']);
