// Captures d'écran du jeu pour le README (2.14) : joue une carrière reproductible (hasard et date
// fixés) dans un vrai navigateur et photographie chaque type d'écran dans docs/screenshots/.
//
// Prérequis : `pnpm build` (le script sert apps/web/dist) et un navigateur Playwright
// (`pnpm exec playwright install chromium`). Lancé par GitHub à chaque envoi sur main et develop.
//
// Sans les logos officiels (non versionnés), le jeu affiche les écussons aux initiales des clubs :
// c'est ce que montrent les captures du dépôt public.
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { setTimeout as wait } from 'node:timers/promises';
import { chromium } from 'playwright';

const root = new URL('../', import.meta.url);
const outDir = process.env.SCREENSHOTS_DIR ?? fileURLToPath(new URL('docs/screenshots/', root));
const PORT = 4317;
const URL_HOME = `http://localhost:${PORT}/`;

mkdirSync(outDir, { recursive: true });

// Serveur de prévisualisation du jeu construit.
const webDir = fileURLToPath(new URL('apps/web/', root));
const server = spawn(
  fileURLToPath(new URL('apps/web/node_modules/.bin/vite', root)),
  ['preview', '--port', String(PORT), '--strictPort'],
  { cwd: webDir, stdio: 'ignore' },
);

async function waitForServer() {
  for (let i = 0; i < 60; i++) {
    try {
      const res = await fetch(URL_HOME);
      if (res.ok) return;
    } catch {
      // Le serveur démarre encore.
    }
    await wait(500);
  }
  throw new Error('Le serveur de prévisualisation ne répond pas');
}

/** Hasard fixé dans la page : une graine, toujours la même carrière. */
const SEEDED_RANDOM = `(() => {
  let a = 0x2a2a2a2a;
  Math.random = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  try { localStorage.setItem('hd-language', 'fr'); } catch {}
})();`;

const shots = new Set();

async function shoot(page, name, locator) {
  if (shots.has(name)) return;
  shots.add(name);
  await wait(250);
  const target = locator ?? page;
  await target.screenshot({ path: `${outDir}/${name}.png`, animations: 'disabled' });
  console.log(`  ✓ ${name}.png`);
}

const clickText = (page, text) => page.getByRole('button', { name: text }).first().click();

async function main() {
  await waitForServer();
  // Navigateur complet (canal « chromium »), sans fenêtre : le même en local et sur GitHub.
  const browser = await chromium.launch({ channel: 'chromium' });
  const page = await browser.newPage({
    viewport: { width: 1280, height: 800 },
    deviceScaleFactor: 1.5,
    reducedMotion: 'reduce',
  });
  await page.clock.install({ time: new Date('2026-09-01T10:00:00Z') });
  await page.addInitScript(SEEDED_RANDOM);
  await page.goto(URL_HOME);

  // Accueil, puis création du joueur.
  await shoot(page, 'accueil');
  await clickText(page, 'Commencer ma carrière');
  await shoot(page, 'creation');
  await page.locator('.option-card', { hasText: 'France' }).first().click();
  for (let i = 0; i < 8 && !(await page.locator('.recap-start').count()); i++) {
    await page.locator('.option-card:not([disabled])').first().click();
    await wait(150);
  }
  await shoot(page, 'recapitulatif');
  await page.locator('.recap-start').click();

  // La carrière : chaque type de carte, une fois.
  const main = page.locator('.turn-card, .result-card').first();
  for (let turn = 0; turn < 400 && shots.size < 10; turn++) {
    await wait(120);
    if (await page.locator('.season-page').count()) {
      await shoot(page, 'bilan', main);
      await clickText(page, 'Continuer');
      continue;
    }
    if (await page.locator('.result-card').count()) {
      if (!shots.has('resultat') && turn > 3) await shoot(page, 'resultat', main);
      await clickText(page, 'Continuer');
      continue;
    }
    if (!(await page.locator('.turn-card').count())) break;
    if (await page.locator('.turn-card.is-nature').count()) await shoot(page, 'nature');
    else if (await page.locator('.turn-card.is-moment').count()) await shoot(page, 'moment');
    else if (await page.locator('.contract-card').count()) await shoot(page, 'mercato');
    else if (await page.locator('.choice-badge[class*="tag-spirit"]').count())
      await shoot(page, 'evenement');
    if (!shots.has('jeu') && turn > 6) await shoot(page, 'jeu');
    const choices = page.locator('.turn-card .choice:not([disabled])');
    // Toujours la même option : la carrière est la même d'une capture à l'autre.
    await choices.nth(turn % Math.max(1, await choices.count())).click();
  }

  await browser.close();
  console.log(`${shots.size} captures dans ${outDir}`);
}

try {
  await main();
} finally {
  server.kill();
}
