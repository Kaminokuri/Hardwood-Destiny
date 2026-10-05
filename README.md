# Hardwood Destiny

Simulateur de carrière de basketteur par choix successifs : du lycée américain jusqu'à la légende NBA.

À chaque tour, une situation et quatre choix. Lycée (4 saisons, recrutement, scolarité), université
(NCAA, March Madness, transfer portal), draft et G League, puis carrière NBA (82 matchs, playoffs,
récompenses, contrats, sponsors, blessures) jusqu'à la retraite, avec un épilogue et un plan B.
Sauvegarde unique en mode Ironman : chaque choix est définitif.

Modes : **Carrière** et **Défi du jour** (même joueur et même objectif pour tout le monde). Le profil
conserve les carrières vécues, le record de points et 34 badges jusqu'au Platine.

> Projet privé — tous droits réservés.

## Démarrer

Prérequis : Node.js 22+ et pnpm (`corepack enable pnpm`).

```bash
pnpm install
pnpm dev        # lance le jeu sur http://localhost:5173
```

| Commande          | Rôle                                                 |
| ----------------- | ---------------------------------------------------- |
| `pnpm dev`        | Jeu en développement                                 |
| `pnpm dev:mobile` | Idem, accessible depuis un téléphone du même réseau  |
| `pnpm test`       | Tests automatiques                                   |
| `pnpm check`      | Lint + types + tests (ce que vérifie GitHub)         |
| `pnpm build`      | Version publiable dans `apps/web/dist`               |
| `pnpm format`     | Mise en forme du code                                |
| `pnpm balance`    | Simulation d'équilibre ([réglages](docs/BALANCE.md)) |

### Tester sur un téléphone ou une tablette

1. Connecte le téléphone au même réseau Wi-Fi que l'ordinateur.
2. Lance `pnpm dev:mobile` : la console affiche une adresse « Network », par exemple
   `http://192.168.1.80:5173/`.
3. Ouvre cette adresse dans le navigateur du téléphone. Les modifications du code s'y affichent
   en direct.

Si la page ne s'ouvre pas, autorise Node.js dans le pare-feu de l'ordinateur (macOS : Réglages
Système → Réseau → Coupe-feu). Pour tester la version publiable : `pnpm build`, puis
`pnpm --filter @hd/web preview --host`.

## Organisation

| Dossier            | Contenu                                                                                                                                                                                          |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `packages/engine`  | Moteur de simulation, sans aucune dépendance d'affichage                                                                                                                                         |
| `packages/data`    | Équipes, lycées, universités, marques, lieux ; noms réels dans les packs de noms                                                                                                                 |
| `packages/content` | Événements narratifs et textes (YAML), compilés en JSON ; tests de simulation de milliers de carrières                                                                                           |
| `apps/web`         | Interface React                                                                                                                                                                                  |
| `docs/`            | Conception : [architecture](docs/ARCHITECTURE.md), [modèle de données](docs/DATA_MODEL.md), [game design](docs/GAME_DESIGN.md), [versions](docs/VERSIONING.md), [plan](docs/DEVELOPMENT_PLAN.md) |

Évolutions : [CHANGELOG.md](CHANGELOG.md) · Idées : [ROADMAP.md](ROADMAP.md)
