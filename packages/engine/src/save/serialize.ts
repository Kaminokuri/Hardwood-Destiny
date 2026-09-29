import { GameStateSchema, type GameState } from '../core/state';

/** Emplacement unique du mode Ironman. */
export const IRONMAN_SLOT = 'ironman';

const FORMAT = 'hardwood-destiny-save';

interface SaveEnvelope {
  format: typeof FORMAT;
  checksum: string;
  state: unknown;
}

export class SaveError extends Error {
  constructor(
    message: string,
    readonly reason: 'corrupted' | 'tampered' | 'invalid',
  ) {
    super(message);
    this.name = 'SaveError';
  }
}

/** Empreinte FNV-1a 32 bits : détecte les corruptions et les modifications manuelles simples. */
function checksum(text: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

export function serialize(state: GameState): string {
  const body = JSON.stringify(state);
  const envelope: SaveEnvelope = { format: FORMAT, checksum: checksum(body), state };
  return JSON.stringify(envelope);
}

export function deserialize(data: string): GameState {
  let envelope: Partial<SaveEnvelope>;
  try {
    envelope = JSON.parse(data) as Partial<SaveEnvelope>;
  } catch {
    throw new SaveError('Sauvegarde illisible', 'corrupted');
  }
  if (envelope.format !== FORMAT || envelope.state === undefined) {
    throw new SaveError("Ce fichier n'est pas une sauvegarde Hardwood Destiny", 'corrupted');
  }
  if (checksum(JSON.stringify(envelope.state)) !== envelope.checksum) {
    throw new SaveError('La sauvegarde a été modifiée', 'tampered');
  }
  const parsed = GameStateSchema.safeParse(envelope.state);
  if (!parsed.success) {
    throw new SaveError('Sauvegarde incompatible avec cette version du jeu', 'invalid');
  }
  return parsed.data;
}
