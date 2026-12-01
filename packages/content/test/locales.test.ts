import { describe, expect, it } from 'vitest';
import { DEFAULT_LANGUAGE, PUBLISHED_LANGUAGES, resources } from '../src';

type Tree = { [key: string]: string | Tree };

/** Toutes les clés d'un espace de noms, à plat : « season.tiles.games » → texte. */
function flatten(
  tree: Tree,
  prefix = '',
  out: Record<string, string> = {},
): Record<string, string> {
  for (const [key, value] of Object.entries(tree)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (typeof value === 'string') out[path] = value;
    else flatten(value, path, out);
  }
  return out;
}

const all = resources as unknown as Record<string, Record<string, Tree>>;
const placeholders = (text: string) =>
  [...text.matchAll(/{{\s*(\w+)\s*}}/g)].map((m) => m[1]).sort();
const reference = Object.fromEntries(
  Object.entries(all[DEFAULT_LANGUAGE]!).map(([ns, tree]) => [ns, flatten(tree)]),
);

describe('traductions', () => {
  for (const language of Object.keys(all).filter((l) => l !== DEFAULT_LANGUAGE)) {
    const published = PUBLISHED_LANGUAGES.includes(language);
    it(`${language} : mêmes variables que le français${published ? ', et aucune clé manquante' : ''}`, () => {
      const problems: string[] = [];
      for (const [ns, keys] of Object.entries(reference)) {
        const translated = flatten(all[language]![ns] ?? {});
        for (const [key, text] of Object.entries(keys)) {
          const other = translated[key];
          if (other === undefined) {
            if (published) problems.push(`${ns}:${key} manquante`);
            continue;
          }
          if (placeholders(other).join() !== placeholders(text).join())
            problems.push(`${ns}:${key} : variables différentes`);
        }
        for (const key of Object.keys(translated))
          if (!(key in keys)) problems.push(`${ns}:${key} inconnue en français`);
      }
      expect(problems).toEqual([]);
    });
  }
});
