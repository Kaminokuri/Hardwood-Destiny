/**
 * Stockage des sauvegardes, indépendant de la plateforme.
 * Le web utilise IndexedDB ; le mobile et le bureau fourniront leur propre implémentation.
 */
export interface SaveStorage {
  read(slot: string): Promise<string | undefined>;
  write(slot: string, data: string): Promise<void>;
  remove(slot: string): Promise<void>;
}

/** Stockage en mémoire, pour les tests et le simulateur d'équilibrage. */
export class MemoryStorage implements SaveStorage {
  private readonly slots = new Map<string, string>();

  async read(slot: string): Promise<string | undefined> {
    return this.slots.get(slot);
  }

  async write(slot: string, data: string): Promise<void> {
    this.slots.set(slot, data);
  }

  async remove(slot: string): Promise<void> {
    this.slots.delete(slot);
  }
}
