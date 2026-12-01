import { describe, expect, it } from 'vitest';
import { IRONMAN_SLOT, MemoryStorage, SaveError, deserialize, newGame, serialize } from '../../src';
import { gameOptions } from '../fixtures';

const state = newGame(gameOptions);

function reasonOf(fn: () => unknown): string | undefined {
  try {
    fn();
  } catch (error) {
    return error instanceof SaveError ? error.reason : 'autre';
  }
  return undefined;
}

describe('sauvegarde', () => {
  it('restaure exactement l’état sauvegardé', async () => {
    const storage = new MemoryStorage();
    await storage.write(IRONMAN_SLOT, serialize(state));
    const data = await storage.read(IRONMAN_SLOT);
    expect(deserialize(data!)).toEqual(state);
  });

  it('détecte une sauvegarde modifiée', () => {
    const tampered = serialize(state).replace('"turnNumber":0', '"turnNumber":5');
    expect(reasonOf(() => deserialize(tampered))).toBe('tampered');
  });

  it('rejette un fichier illisible', () => {
    expect(reasonOf(() => deserialize('pas du json'))).toBe('corrupted');
    expect(reasonOf(() => deserialize('{"format":"autre"}'))).toBe('corrupted');
  });

  it('migre une carrière 0.3 vers le format actuel', () => {
    const current = JSON.parse(serialize(state)).state;
    const v3 = {
      ...current,
      meta: { ...current.meta, schemaVersion: 3 },
      clock: { season: '2026-27', turnNumber: 0 },
    };
    for (const key of ['status', 'relations', 'flags', 'story', 'log']) delete v3[key];
    const body = JSON.stringify(v3);
    let hash = 0x811c9dc5;
    for (let i = 0; i < body.length; i++) {
      hash ^= body.charCodeAt(i);
      hash = Math.imul(hash, 0x01000193);
    }
    const save = JSON.stringify({
      format: 'hardwood-destiny-save',
      checksum: (hash >>> 0).toString(16).padStart(8, '0'),
      state: v3,
    });
    const migrated = deserialize(save);
    expect(migrated.player).toEqual(state.player);
    expect(migrated.status.morale).toBe(60);
    expect(migrated.relations.family).toBe(40);
    expect(migrated.pending).toBeUndefined();
  });

  it('convertit la création d’une carrière 2.3 (style de vie, entourage à cinq choix)', () => {
    const current = JSON.parse(serialize(state)).state;
    const identity = { ...current.player.identity };
    for (const key of ['origin', 'adolescence', 'dream']) delete identity[key];
    const v11 = {
      ...current,
      meta: { ...current.meta, schemaVersion: 11 },
      player: {
        ...current.player,
        identity: {
          ...identity,
          background: 'middle',
          lifestyle: 'streetballer',
          entourage: 'aau_mentor',
        },
      },
    };
    const body = JSON.stringify(v11);
    let hash = 0x811c9dc5;
    for (let i = 0; i < body.length; i++) {
      hash ^= body.charCodeAt(i);
      hash = Math.imul(hash, 0x01000193);
    }
    const migrated = deserialize(
      JSON.stringify({
        format: 'hardwood-destiny-save',
        checksum: (hash >>> 0).toString(16).padStart(8, '0'),
        state: v11,
      }),
    );
    expect(migrated.player.identity).toMatchObject({
      origin: 'playground',
      adolescence: 'balanced',
      entourage: 'agent',
    });
    expect(migrated.player.identity.dream).toBeUndefined();
    expect('lifestyle' in migrated.player.identity).toBe(false);
  });

  it('signale une sauvegarde 0.1 comme trop ancienne', () => {
    // Sauvegarde réelle produite par la 0.1 « Goku ».
    const v01 =
      '{"format":"hardwood-destiny-save","checksum":"CHECK","state":{"meta":{"gameVersion":"0.1.0","schemaVersion":1,"createdAt":"2026-09-30T00:00:00.000Z","mode":"ironman"},"rng":{"seed":"SAVE","state":[1,2,3,4]},"clock":{"season":"2026-27","turnNumber":0},"phase":"creation"}}';
    const stateJson = v01.slice(v01.indexOf('"state":') + 8, -1);
    let hash = 0x811c9dc5;
    for (let i = 0; i < stateJson.length; i++) {
      hash ^= stateJson.charCodeAt(i);
      hash = Math.imul(hash, 0x01000193);
    }
    const save = v01.replace('CHECK', (hash >>> 0).toString(16).padStart(8, '0'));
    expect(reasonOf(() => deserialize(save))).toBe('obsolete');
  });
});
