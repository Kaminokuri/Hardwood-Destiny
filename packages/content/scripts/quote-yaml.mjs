// Met entre guillemets les textes YAML qui contiennent « : » ou commencent par « (évite les erreurs de syntaxe).
// Usage : node scripts/quote-yaml.mjs <fichier.yaml>…
import { readFileSync, writeFileSync } from 'node:fs';

for (const file of process.argv.slice(2)) {
  let count = 0;
  const lines = readFileSync(file, 'utf8')
    .split('\n')
    .map((line) => {
      const m = /^(\s+)(label|result|success|failure|title|text): (.+)$/.exec(line);
      if (!m || /^["']/.test(m[3]) || !/: |^«|#/.test(m[3])) return line;
      count++;
      return `${m[1]}${m[2]}: "${m[3].replace(/"/g, '\\"')}"`;
    });
  writeFileSync(file, lines.join('\n'));
  console.log(`${file} : ${count} ligne(s) mise(s) entre guillemets`);
}
