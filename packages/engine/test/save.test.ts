import { describe, expect, it } from 'vitest';
import { IRONMAN_SLOT, MemoryStorage, SaveError, deserialize, newGame, serialize } from '../src';

const state = newGame({ seed: 'SAVE', gameVersion: '0.1.0', now: '2026-09-30T00:00:00.000Z' });

describe('sauvegarde', () => {
  it('restaure exactement l’état sauvegardé', async () => {
    const storage = new MemoryStorage();
    await storage.write(IRONMAN_SLOT, serialize(state));
    const data = await storage.read(IRONMAN_SLOT);
    expect(deserialize(data!)).toEqual(state);
  });

  it('détecte une sauvegarde modifiée', () => {
    const tampered = serialize(state).replace('"turnNumber":0', '"turnNumber":5');
    expect(() => deserialize(tampered)).toThrow(SaveError);
    try {
      deserialize(tampered);
    } catch (error) {
      expect((error as SaveError).reason).toBe('tampered');
    }
  });

  it('rejette un fichier illisible', () => {
    expect(() => deserialize('pas du json')).toThrow(SaveError);
    expect(() => deserialize('{"format":"autre"}')).toThrow(SaveError);
  });
});
