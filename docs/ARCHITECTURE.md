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
newGame({ setup, seed, gameVersion, now, challenge? }): GameState
prepareTurn(state, content): GameState             // tire l'événement du tour (sauvegardé : Ironman)
getTurnView(state, content): TurnView              // numéro, événement, étape, options A–D (cotes, coûts, offres)
choose(state, content, optionId): GameState        // joue le choix ; le résultat est dans state.lastOutcome
acknowledgeOutcome(state): GameState               // le joueur a lu le résultat
describeScene(state, event.scene): SceneDescriptor // ce que montre la scène (2D aujourd'hui, 3D demain)
```

- Lectures complémentaires, sans effet : `careerEpilogue`, `careerScore`, `careerHonours`, `earnedBadges`,
  `appeal`, `teamAmbition`, `contractYearsLeft`, `dailyChallenge`, `recordCareer` (profil)…
- Tous les textes sont des **clés de traduction avec des paramètres**, jamais du texte brut.
- Les dates (création, jour du défi) sont **injectées** par l'application : le moteur reste déterministe.

### Description de scène

```ts
interface SceneDescriptor {
  location:
    | 'hs_gym'
    | 'school'
    | 'home'
    | 'street_court'
    | 'locker_room'
    | 'coach_office'
    | 'hospital'
    | 'arena'
    | 'press_room';
  mood: 'calm' | 'tense' | 'fun' | 'sad' | 'celebration';
  actors: Array<{ role: 'player' | CastRole; heightCm: number; weightKg: number; name?: string }>;
}
```

Le moteur décide **qui** est à l'écran et **avec quelle morphologie**. L'interface décide **comment** le
dessiner : `SceneRenderer` (`apps/web/src/game/Scene.tsx`) est le contrat de rendu ; `Scene2D` en est
l'implémentation actuelle, le futur rendu 3D en sera une autre. **Le moteur ne changera pas.**

### Thème graphique (préparation de la refonte)

- `apps/web/src/styles/tokens.css` : **toutes** les couleurs, typographies et teintes, en variables CSS.
- `apps/web/src/styles/NN-zone.css` : une feuille par zone de l'interface, importées dans l'ordre par `index.css`.
- `apps/web/src/theme/cast.ts` : couleurs des tenues des personnages et teinte de peau des silhouettes.
- Aucune règle de jeu dans l'interface : les calculs (popularité, ambition d'une équipe, points…) viennent du moteur.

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

### Nations (2.0)

- `core/nation.ts` : première phase d'une nation (`firstPhase`), monnaie (`homeCurrency`, `phaseCurrency`,
  `convert`) et nation hôte (`hostNation` : un Français au lycée ou en NCAA joue sur les données américaines).
- Filière française : `FR_YOUTH` (U15 → U18 : club amateur, Pôle Espoirs, centre de formation, INSEP),
  puis `EURO_PRO` (Espoirs, championnats français, clubs étrangers). État du joueur : `career/europe.ts`.
- Monde européen (`career/leagues.ts`) : part de `data/teams/europe.json` (saison réelle) puis simule
  chaque saison classements, montées et descentes, force des clubs et coupes d'Europe ; il est sauvegardé
  dans la partie (`state.world`).
- Ajouter une nation : son dossier `data/nations/<code>/` (lieux, noms), son enregistrement dans
  `data/src/index.ts`, sa filière dans `core/nation.ts`, puis `playable: true` dans `nations.json` quand elle
  est complète (le moteur accepte toute nation dont les données existent ; l'interface ne propose que les
  nations publiées).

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

- Un emplacement par mode : `ironman` (carrière) et `daily` (Défi du jour). Sauvegarde automatique
  **juste après chaque choix, avant l'affichage du résultat**.
- L'état contient la graine et la position du générateur aléatoire : recharger la page redonne le même résultat.
  Impossible de relancer les dés.
- Stockage via une interface `SaveStorage` (IndexedDB sur le web, système de fichiers sur mobile / bureau plus tard).
- Chaque sauvegarde porte la **version du jeu** et une **version de schéma**, avec une empreinte (FNV-1a).
  Des migrations assurent que les sauvegardes survivent aux mises à jour.
- Le **profil** (emplacement `profile`) est stocké à part : carrières terminées, record, badges et résultats
  du Défi du jour, conservés d'une partie à l'autre.

## Extensibilité prévue (sans l'implémenter tout de suite)

| Futur                       | Ce qui est préparé dès maintenant                                                                                                  |
| --------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| WNBA / joueuses             | Champ `sex` sur le joueur, courbes de croissance par sexe dans les données, ligues déclaratives, contexte de genre dans les textes |
| Nationalités / Europe       | Champ `nationality`, phases et ligues déclaratives, fichiers de règles par ligue                                                   |
| Mode Histoire               | Création de carrière à partir d'un « scénario » (état initial + événements imposés)                                                |
| Choix du mode de sauvegarde | `SaveStorage` gère déjà plusieurs emplacements, seule l'interface limite à un                                                      |
| Mobile / bureau             | Moteur sans API navigateur, stockage abstrait, interface responsive                                                                |
| 3D                          | Descriptions de scène émises par le moteur                                                                                         |
