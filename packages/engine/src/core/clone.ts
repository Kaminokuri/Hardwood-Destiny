/**
 * Copie profonde d'un état JSON. Volontairement sans `structuredClone`, absent de certains
 * environnements (mobile) : l'état de partie est du JSON pur, donc cette copie est exacte.
 */
export function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}
