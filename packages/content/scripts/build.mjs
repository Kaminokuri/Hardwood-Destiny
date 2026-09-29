// Compile les fichiers YAML de src/locales en un seul JSON (generated/locales.json).
// Chaque dossier de src/locales est une langue, chaque fichier .yaml un espace de noms.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const localesDir = join(root, 'src', 'locales');
const outDir = join(root, 'generated');

const locales = {};
for (const lang of readdirSync(localesDir)) {
  locales[lang] = {};
  for (const file of readdirSync(join(localesDir, lang)).filter((f) => f.endsWith('.yaml'))) {
    const namespace = basename(file, '.yaml');
    try {
      locales[lang][namespace] = parse(readFileSync(join(localesDir, lang, file), 'utf8')) ?? {};
    } catch (error) {
      console.error(`Erreur YAML dans ${lang}/${file} : ${error.message}`);
      process.exit(1);
    }
  }
}

mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, 'locales.json'), JSON.stringify(locales, null, 2) + '\n');
console.log(`Contenu compilé : ${Object.keys(locales).join(', ')}`);
