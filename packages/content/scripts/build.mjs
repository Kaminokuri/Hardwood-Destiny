// Compile le contenu YAML en JSON :
// - src/locales/<langue>/<espace>.yaml       → espace de noms « espace »
// - src/locales/<langue>/<dossier>/*.yaml    → fusionnés dans l'espace de noms « dossier »
// - src/events/calendar.yaml + src/events/**/*.yaml → generated/content.json
import { mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = join(root, 'generated');

function readYaml(file) {
  try {
    return parse(readFileSync(file, 'utf8')) ?? {};
  } catch (error) {
    console.error(`Erreur YAML dans ${relative(root, file)} : ${error.message}`);
    process.exit(1);
  }
}

function deepMerge(target, source, path) {
  for (const [key, value] of Object.entries(source)) {
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      target[key] ??= {};
      deepMerge(target[key], value, `${path}.${key}`);
    } else {
      if (key in target) {
        console.error(`Clé de traduction en double : ${path}.${key}`);
        process.exit(1);
      }
      target[key] = value;
    }
  }
}

const yamlFiles = (dir) =>
  readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) return yamlFiles(full);
    return name.endsWith('.yaml') ? [full] : [];
  });

// Traductions
const localesDir = join(root, 'src', 'locales');
const locales = {};
for (const lang of readdirSync(localesDir)) {
  locales[lang] = {};
  for (const entry of readdirSync(join(localesDir, lang))) {
    const full = join(localesDir, lang, entry);
    if (statSync(full).isDirectory()) {
      locales[lang][entry] ??= {};
      for (const file of yamlFiles(full)) deepMerge(locales[lang][entry], readYaml(file), entry);
    } else if (entry.endsWith('.yaml')) {
      locales[lang][basename(entry, '.yaml')] = readYaml(full);
    }
  }
}

// Événements
const eventsDir = join(root, 'src', 'events');
const calendar = readYaml(join(eventsDir, 'calendar.yaml'));
const events = yamlFiles(eventsDir)
  .filter((f) => basename(f) !== 'calendar.yaml')
  .flatMap((f) => readYaml(f));

mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, 'locales.json'), JSON.stringify(locales, null, 2) + '\n');
writeFileSync(join(outDir, 'content.json'), JSON.stringify({ calendar, events }, null, 2) + '\n');
console.log(`Contenu compilé : ${Object.keys(locales).join(', ')} · ${events.length} événements`);
