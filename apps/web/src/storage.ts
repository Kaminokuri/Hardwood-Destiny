import type { SaveStorage } from '@hd/engine';
import { createStore, del, get, set } from 'idb-keyval';

/** Sauvegardes du navigateur, dans IndexedDB. */
export class IndexedDbStorage implements SaveStorage {
  private readonly store = createStore('hardwood-destiny', 'saves');

  async read(slot: string): Promise<string | undefined> {
    return get<string>(slot, this.store);
  }

  async write(slot: string, data: string): Promise<void> {
    await set(slot, data, this.store);
  }

  async remove(slot: string): Promise<void> {
    await del(slot, this.store);
  }
}
