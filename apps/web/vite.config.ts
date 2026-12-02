import { readFileSync } from 'node:fs';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// Source unique de la version : le package.json racine.
const root = JSON.parse(readFileSync(new URL('../../package.json', import.meta.url), 'utf8')) as {
  version: string;
  author: string;
  hardwood: { codename: string };
};

export default defineConfig({
  plugins: [react()],
  // Chemins relatifs : le build fonctionne aussi bien sur un hébergement web qu'emballé en appli.
  base: './',
  define: {
    __APP_VERSION__: JSON.stringify(root.version),
    __APP_CODENAME__: JSON.stringify(root.hardwood.codename),
    // Crédit du pied de page : l'auteur déclaré dans le package.json racine.
    __APP_AUTHOR__: JSON.stringify(root.author),
  },
});
