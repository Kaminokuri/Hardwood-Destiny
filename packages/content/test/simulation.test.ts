import {
  ContentPackSchema,
  EntourageSchema,
  LifestyleSchema,
  POSITIONS,
  Rng,
  acknowledgeOutcome,
  calendarSteps,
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
const N = 1500;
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
  for (let guard = 0; guard < 200; guard++) {
    const view = getTurnView(state, content);
    if (view.kind === 'end_of_content') return state;
    const option = rng.pick(view.options.filter((o) => o.available));
    state = acknowledgeOutcome(choose(state, content, option.id));
  }
  throw new Error('La carrière ne se termine pas');
}

const careers = Array.from({ length: N }, (_, i) => simulate(`S${i}`));
const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
const share = (pred: (c: GameState) => boolean) => careers.filter(pred).length / N;

describe('simulation de carrières au lycée', () => {
  it('joue tout le calendrier sans blocage', () => {
    const turns = calendarSteps(content).reduce((sum, step) => sum + step.turns, 0);
    for (const c of careers) expect(c.log).toHaveLength(turns);
  });

  it('commence par le choix du lycée puis le premier jour', () => {
    for (const c of careers) {
      expect(c.log[0]?.eventId).toBe('hs.school_choice');
      expect(c.log[1]?.eventId).toBe('hs.first_day');
      expect(c.school).toBeDefined();
    }
  });

  it('rend chaque événement atteignable', () => {
    const seen = new Set(careers.flatMap((c) => c.log.map((l) => l.eventId)));
    // Événements aux conditions exigeantes : tolérés s'ils manquent dans l'échantillon.
    const rare = new Set(['y.mcdonalds', 'a.no_pass_no_play', 'a.cheating', 'm.bench_chance']);
    for (const event of content.events) {
      if (!rare.has(event.id)) expect(seen.has(event.id), event.id).toBe(true);
    }
  });

  it('offre des parcours variés', () => {
    const sequences = new Set(careers.map((c) => c.log.map((l) => l.eventId).join('>')));
    expect(sequences.size / N).toBeGreaterThan(0.95);
  });

  it('ne rejoue jamais un événement unique', () => {
    const once = new Set(content.events.filter((e) => e.once).map((e) => e.id));
    for (const c of careers) {
      const ids = c.log.map((l) => l.eventId).filter((id) => once.has(id));
      expect(new Set(ids).size).toBe(ids.length);
    }
  });

  it('garde la varsity freshman rare mais accessible', () => {
    const varsity = share((c) => c.career.seasons[0]?.level === 'varsity');
    expect(varsity).toBeGreaterThan(0.1);
    expect(varsity).toBeLessThan(0.55);
  });

  it('joue quatre saisons complètes, avec une production qui grandit', () => {
    for (const c of careers) {
      expect(c.career.seasons.map((s) => s.schoolYear)).toEqual([
        'freshman',
        'sophomore',
        'junior',
        'senior',
      ]);
      for (const season of c.career.seasons) expect(season.wins + season.losses).toBe(25);
    }
    const ppg = (year: number) =>
      mean(
        careers.map(
          (c) =>
            c.career.seasons[year]!.totals.pts / Math.max(1, c.career.seasons[year]!.totals.games),
        ),
      );
    expect(ppg(0)).toBeGreaterThan(2);
    expect(ppg(3)).toBeGreaterThan(ppg(0));
  });

  it('propose 1 à 3 moments décisifs par saison en moyenne', () => {
    const perSeason = mean(
      careers.map((c) => c.log.filter((l) => l.eventId.startsWith('m.')).length / 4),
    );
    expect(perSeason).toBeGreaterThanOrEqual(1);
    expect(perSeason).toBeLessThanOrEqual(3.5);
  });

  it('fait progresser le joueur au fil du lycée', () => {
    const gain = mean(careers.map((c, i) => playerOverall(c) - startOveralls[i]!));
    expect(gain).toBeGreaterThan(8);
    expect(gain).toBeLessThan(28);
  });

  it('termine le lycée avec une éligibilité NCAA et un engagement', () => {
    for (const c of careers) {
      expect(c.academics.eligibility).toBeDefined();
      expect(c.recruiting.committed).toBeDefined();
      expect(c.academics.yearGpas).toHaveLength(4);
    }
    const qualifiers = share((c) => c.academics.eligibility === 'qualifier');
    expect(qualifiers).toBeGreaterThan(0.5);
    expect(qualifiers).toBeLessThan(0.97);
  });

  it('rend les 5 étoiles rares et les offres cohérentes avec les étoiles', () => {
    expect(share((c) => c.recruiting.stars === 5)).toBeLessThan(0.08);
    const powerRate = (stars: number) => {
      const group = careers.filter((c) => c.recruiting.stars === stars);
      return group.length
        ? group.filter((c) => c.recruiting.offers.some((o) => o.tier === 'power')).length /
            group.length
        : 0;
    };
    expect(powerRate(4)).toBeGreaterThan(powerRate(2));
  });
});
