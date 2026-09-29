# Architecture technique

## Principes directeurs

1. **Le moteur ne connaît pas l'affichage.** La logique de jeu est du TypeScript pur, sans DOM, sans React
   et sans API propre au navigateur. N'importe quelle interface (2D web, 3D, mobile, bureau, serveur) peut l'utiliser.
2. **Le contenu est séparé du code.** Événements, choix, textes, équipes, noms et règles sont des données.
   On enrichit le jeu sans toucher au moteur.
3. **Tout ce qui s'affiche est traduisible.** Aucun texte en dur : uniquement des clés de traduction.
4. **Tous les noms réels sont isolés** dans des packs de noms interchangeables.
5. **Le jeu est déterministe.** Un générateur aléatoire avec graine, dont l'état est sauvegardé :
   même état + même choix = même résultat. C'est indispensable pour les tests, l'équilibrage et le mode Ironman.

## Stack

| Rôle                        | Outil                                                                                  |
| --------------------------- | -------------------------------------------------------------------------------------- |
| Langage                     | TypeScript (mode strict) partout                                                       |
| Gestion du monorepo         | pnpm workspaces                                                                        |
| Moteur                      | TypeScript pur, état immuable et sérialisable en JSON                                  |
| Validation des données      | Zod (schémas partagés entre les données, le moteur et l'interface)                     |
| Contenu narratif            | YAML (écriture) compilé en JSON (exécution)                                            |
| Traduction                  | i18next (gère le pluriel et le « contexte », utile pour accorder au féminin plus tard) |
| Interface V1                | React + Vite, CSS responsive (mobile dès le départ)                                    |
| Interface 3D (plus tard)    | React Three Fiber (Three.js)                                                           |
| Tests                       | Vitest, avec un simulateur d'équilibrage en ligne de commande                          |
| Qualité                     | ESLint, Prettier, GitHub Actions (tests à chaque push)                                 |
| Mobile / bureau (plus tard) | Capacitor / Tauri, qui emballent la même application web                               |
| Publication web (plus tard) | Site statique (GitHub Pages, Netlify ou Vercel), sans serveur                          |

## Structure du dépôt

```
hardwood-destiny/
├─ packages/
│  ├─ engine/            # moteur de simulation (aucune dépendance d'affichage)
│  │  ├─ src/core/       # état, RNG, boucle de tours, machine de phases
│  │  ├─ src/player/     # attributs, croissance, progression, blessures
│  │  ├─ src/sim/        # simulation de matchs et de saisons, moments décisifs
│  │  ├─ src/events/     # sélection des événements, conditions, effets
│  │  ├─ src/economy/    # argent, dépenses, contrats, sponsors
│  │  ├─ src/career/     # lycée, NCAA, draft, G League, NBA, retraite
│  │  └─ src/save/       # sérialisation, migrations, contrôle d'intégrité
│  ├─ data/              # données de référence + schémas Zod
│  │  ├─ schemas/
│  │  ├─ leagues/        # règles par ligue et par saison (NBA, G League, NCAA, lycée)
│  │  ├─ teams/          # équipes (identifiants et attributs, SANS les noms)
│  │  ├─ brands/
│  │  └─ packs/real/     # tous les noms réels (équipes, ligues, marques, trophées…)
│  ├─ content/           # événements narratifs
│  │  ├─ events/         # structure des événements (YAML)
│  │  └─ locales/fr/     # textes français (UI + événements)
│  └─ ui-kit/            # (plus tard) composants partagés web / mobile
├─ apps/
│  └─ web/               # application React
├─ tools/
│  ├─ build-content/     # compilation YAML → JSON + validation
│  ├─ import-data/       # scripts d'import des équipes (NCAA, lycées)
│  └─ balance-sim/       # simule des milliers de carrières, sort des statistiques
├─ docs/
├─ CHANGELOG.md
├─ ROADMAP.md
└─ .github/workflows/
```

## Le contrat entre le moteur et l'interface

L'interface ne fait qu'appeler ces fonctions et afficher ce qu'elles renvoient :

```ts
newCareer(setup: PlayerSetup, seed: string): GameState
currentTurn(state: GameState): Turn          // ce qu'il faut afficher
choose(state: GameState, optionId: OptionId): { state: GameState; outcome: Outcome }
```

- `Turn` contient : le numéro du choix, un titre, le contexte (« JUNIOR 2028 · TITULAIRE · #21 »),
  une **scène**, un texte de narration et 4 options (A–D) avec leurs éventuels prérequis ou coûts.
- `Outcome` contient : le texte du résultat, les changements (« TIR +3 », « 💰 -2 000 $ ») et les éventuels
  panneaux à afficher (bilan de fin de saison, feuille de match, offre de contrat…).
- Tous les textes sont des **clés de traduction avec des paramètres**, jamais du texte brut.

### Description de scène

```ts
interface Scene {
  location: 'hs_gym' | 'college_arena' | 'nba_arena' | 'locker_room' | 'home' | 'office' | 'draft_stage' | …
  cast: Array<{ role: 'player' | 'coach' | 'agent' | 'rival' | 'teammate' | 'parent' | 'scout' | …; pose?: string }>
  mood?: 'tense' | 'celebration' | 'calm' | …
  teamColors?: string   // identifiant d'équipe → couleurs du maillot
}
```

L'interface 2D affiche un fond et deux silhouettes (le joueur plus un autre personnage, comme dans la vidéo).
L'interface 3D se servira de la même description pour poser la caméra, les personnages et le décor.
**Le moteur ne changera pas.**

## Machine de phases de carrière

```
CREATION → HIGH_SCHOOL (4 saisons)
             ├─→ NCAA (1 à 4+ saisons) ─→ DRAFT
             ├─→ G_LEAGUE (voie pro directe, selon les règles en vigueur)
             └─→ FIN (abandon / blessure)
DRAFT → NBA | G_LEAGUE (non drafté, two-way, Exhibit 10…) | FIN
NBA ⇄ G_LEAGUE → RETRAITE (volontaire, blessure, ou 42 ans maximum) → LEGACY
```

Les transitions autorisées et leurs conditions (âge, éligibilité) sont décrites dans les règles de ligue
(`data/leagues`) : ajouter une ligue étrangère ou la WNBA reviendra à ajouter des données et une phase.

## Format d'un événement

La structure (`content/events/high_school/tryouts.yaml`) :

```yaml
id: hs.tryout_varsity
phase: high_school
when: { schoolYear: 1, stage: preseason }
once: true
weight: 10
scene: { location: hs_gym, cast: [player, coach], mood: tense }
options:
  - id: a
    check: { attrs: { shooting: 0.6, iq: 0.4 }, difficulty: 55 }
    onSuccess: [{ setRole: varsity_bench }, { attr: shooting, delta: 1 }]
    onFailure: [{ setRole: jv_starter }, { morale: -5 }]
  - id: b
    cost: { money: 300 }
    effects: [{ attr: finishing, delta: 2 }, { fatigue: 10 }]
  # … c, d
```

Les textes (`content/locales/fr/events/high_school.yaml`) :

```yaml
hs.tryout_varsity:
  title: Essais varsity
  prompt: 'Le coach {{coach}} observe les essais. Seuls deux freshmen seront retenus.'
  options:
    a: { label: 'Tout miser sur ton tir', success: '…', failure: '…' }
```

Un outil compile et valide le tout : chaque clé doit exister, chaque effet doit être valide, etc.
Une faute de frappe fait échouer les tests au lieu de planter le jeu.

## Traduction (i18n)

- `content/locales/<langue>/` : `ui.yaml` (interface) et `events/*.yaml` (narration).
- Paramètres nommés (`{{team}}`, `{{points}}`), pluriels et **contexte de genre** (i18next) :
  les textes pourront s'accorder au féminin quand la WNBA arrivera.
- Les noms (équipes, marques…) passent par le pack de noms, jamais directement dans les phrases.

## Packs de noms

- Les données de jeu ne manipulent que des **identifiants** (`nba.bos`, `ncaa.duke`, `brand.nike`).
- `data/packs/real/fr.json` (et plus tard `en.json`) associe identifiant → nom affiché, abréviation, surnom.
- Remplacer les noms réels = créer `packs/alt/` et changer une ligne de configuration.
- Même principe pour les **personnes réelles** (joueurs, staff, agents) : leurs rattachements (équipe, saison,
  rôle) sont dans `data/people/`, leurs noms dans `packs/real/people.json`. Voir [DATA_MODEL.md](DATA_MODEL.md).

## Sauvegarde Ironman

- Un seul emplacement. Sauvegarde automatique **juste après chaque choix, avant l'affichage du résultat**.
- L'état contient la graine et la position du générateur aléatoire : recharger la page redonne le même résultat.
  Impossible de relancer les dés.
- Stockage via une interface `SaveStorage` (IndexedDB sur le web, système de fichiers sur mobile / bureau plus tard).
- Chaque sauvegarde porte la **version du jeu** et une **version de schéma**. Des migrations assurent que les
  sauvegardes survivent aux mises à jour mineures.
- Les succès (achievements) et l'historique des carrières terminées sont stockés **à part**,
  pour être conservés d'une partie à l'autre.

## Extensibilité prévue (sans l'implémenter tout de suite)

| Futur                       | Ce qui est préparé dès maintenant                                                                                                  |
| --------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| WNBA / joueuses             | Champ `sex` sur le joueur, courbes de croissance par sexe dans les données, ligues déclaratives, contexte de genre dans les textes |
| Nationalités / Europe       | Champ `nationality`, phases et ligues déclaratives, fichiers de règles par ligue                                                   |
| Mode Histoire               | Création de carrière à partir d'un « scénario » (état initial + événements imposés)                                                |
| Choix du mode de sauvegarde | `SaveStorage` gère déjà plusieurs emplacements, seule l'interface limite à un                                                      |
| Mobile / bureau             | Moteur sans API navigateur, stockage abstrait, interface responsive                                                                |
| 3D                          | Descriptions de scène émises par le moteur                                                                                         |
