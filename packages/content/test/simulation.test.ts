import {
  ContentPackSchema,
  calendarSteps,
  EntourageSchema,
  LifestyleSchema,
  POSITIONS,
  Rng,
  acknowledgeOutcome,
  choose,
  getTurnView,
  newGame,
  playerOverall,
  prepareTurn,
  rollIdentity,
  type GameState,
} from '@hd/engine';
import { describe, expect, it } from 'vitest';
import { rawContent } from '../src';

const content = ContentPackSchema.parse(rawContent);
const N = 2000;
/** Note générale de départ de chaque carrière simulée. */
const startOveralls: number[] = [];

/** Joue une carrière jusqu'à la fin du contenu, en choisissant des options disponibles au hasard. */
function simulate(seed: string): GameState {
  const rng = Rng.fromSeed(`sim:${seed}`);
  let state = prepareTurn(
    newGame({
      seed,
      gameVersion: 'sim',
      now: '2026-09-30T00:00:00.000Z',
      setup: {
        nationality: 'US',
        position: rng.pick(POSITIONS),
        background: rng.pick(['modest', 'middle', 'wealthy'] as const),
        lifestyle: rng.pick(LifestyleSchema.options),
        entourage: rng.pick(EntourageSchema.options),
        identity: rollIdentity('US', seed),
      },
    }),
    content,
  );
  startOveralls.push(playerOverall(state));
  for (let guard = 0; guard < 100; guard++) {
    const view = getTurnView(state, content);
    if (view.kind === 'end_of_content') return state;
    const option = rng.pick(view.options.filter((o) => o.available));
    state = acknowledgeOutcome(choose(state, content, option.id));
  }
  throw new Error('La carrière ne se termine pas');
}

const careers = Array.from({ length: N }, (_, i) => simulate(`S${i}`));

describe('simulation de carrières', () => {
  it('joue tout le calendrier sans blocage', () => {
    const turns = calendarSteps(content).reduce((sum, step) => sum + step.turns, 0);
    for (const c of careers) expect(c.log).toHaveLength(turns);
  });

  it('commence toujours par le premier jour, puis rend chaque événement atteignable', () => {
    for (const c of careers) expect(c.log[0]?.eventId).toBe('hs.first_day');
    const seen = new Set(careers.flatMap((c) => c.log.map((l) => l.eventId)));
    for (const event of content.events) expect(seen.has(event.id), event.id).toBe(true);
  });

  it('offre des parcours variés', () => {
    const sequences = new Set(careers.map((c) => c.log.map((l) => l.eventId).join('>')));
    expect(sequences.size / N).toBeGreaterThan(0.5);
  });

  it('garde la varsity freshman rare mais accessible', () => {
    const varsity = careers.filter((c) => c.flags.includes('varsity')).length / N;
    expect(varsity).toBeGreaterThan(0.1);
    expect(varsity).toBeLessThan(0.55);
  });

  it('joue une saison complète avec un bilan cohérent', () => {
    for (const c of careers) {
      const season = c.career.seasons[0]!;
      expect(season.wins + season.losses).toBe(25);
      expect(season.totals.games).toBeGreaterThanOrEqual(25);
    }
    const ppg = careers.map(
      (c) => c.career.seasons[0]!.totals.pts / c.career.seasons[0]!.totals.games,
    );
    const avg = ppg.reduce((a, b) => a + b, 0) / N;
    expect(avg).toBeGreaterThan(3);
    expect(avg).toBeLessThan(14);
  });

  it('propose 1 à 3 moments décisifs par saison en moyenne', () => {
    const moments = careers.map((c) => c.log.filter((l) => l.eventId.startsWith('m.')).length);
    const avg = moments.reduce((a, b) => a + b, 0) / N;
    expect(avg).toBeGreaterThanOrEqual(1);
    expect(avg).toBeLessThanOrEqual(3.5);
  });

  it('fait progresser le joueur de quelques points sur la saison', () => {
    const gains = careers.map((c, i) => playerOverall(c) - startOveralls[i]!);
    const avg = gains.reduce((a, b) => a + b, 0) / N;
    expect(avg).toBeGreaterThan(2);
    expect(avg).toBeLessThan(8);
  });

  it('ne rejoue jamais un événement unique', () => {
    const once = new Set(content.events.filter((e) => e.once).map((e) => e.id));
    for (const c of careers) {
      const ids = c.log.map((l) => l.eventId).filter((id) => once.has(id));
      expect(new Set(ids).size).toBe(ids.length);
    }
  });
});
