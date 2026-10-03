import {
  ContentPackSchema,
  EntourageSchema,
  FamilyBackgroundSchema,
  GameStateSchema,
  LifestyleSchema,
  POSITIONS,
  Rng,
  acknowledgeOutcome,
  choose,
  deserialize,
  emptyProfile,
  getTurnView,
  newGame,
  prepareTurn,
  recordCareer,
  rollIdentity,
  serialize,
} from '@hd/engine';
import { describe, expect, it } from 'vitest';
import { rawContent } from '../src';

const content = ContentPackSchema.parse(rawContent);

/** Forme canonique (clés triées, valeurs absentes ignorées) pour comparer deux états. */
const canonical = (value: unknown): unknown => {
  if (Array.isArray(value)) return value.map(canonical);
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.keys(value)
        .sort()
        .filter((k) => (value as Record<string, unknown>)[k] !== undefined)
        .map((k) => [k, canonical((value as Record<string, unknown>)[k])]),
    );
  }
  return value;
};

function finite(value: unknown): boolean {
  if (typeof value === 'number') return Number.isFinite(value);
  if (value && typeof value === 'object') return Object.values(value).every(finite);
  return true;
}

describe('robustesse : carrières complètes', () => {
  it('reste valide, sauvegardable et cohérente à chaque étape, jusqu’au bout', () => {
    for (let i = 0; i < 150; i++) {
      const seed = `R${i}`;
      const rng = Rng.fromSeed(`robust:${seed}`);
      let state = prepareTurn(
        newGame({
          seed,
          gameVersion: 'test',
          now: '2026-10-03T00:00:00.000Z',
          setup: {
            nationality: 'US',
            position: rng.pick(POSITIONS),
            background: rng.pick(FamilyBackgroundSchema.options),
            lifestyle: rng.pick(LifestyleSchema.options),
            entourage: rng.pick(EntourageSchema.options),
            identity: rollIdentity('US', seed),
          },
        }),
        content,
      );
      let turns = 0;
      for (; turns < 1000; turns++) {
        const view = getTurnView(state, content);
        if (view.kind === 'end_of_content') break;
        const available = view.options.filter((o) => o.available);
        expect(available.length, view.event.id).toBeGreaterThan(0);
        state = choose(state, content, rng.pick(available).id);
        if (turns % 25 === 0) {
          expect(GameStateSchema.safeParse(state).success).toBe(true);
          expect(canonical(deserialize(serialize(state)))).toEqual(canonical(state));
          expect(finite(state)).toBe(true);
        }
        state = acknowledgeOutcome(state);
      }
      expect(turns).toBeLessThan(1000);
      expect(['retired', 'overseas']).toContain(state.phase);
      expect(recordCareer(emptyProfile(), state, '2026-10-03').careers).toHaveLength(1);
    }
  }, 120_000);
});
