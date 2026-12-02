# Gestion des versions

## Format : `MAJEUR.MINEUR.CORRECTIF` (Semantic Versioning, format complet)

Les trois chiffres sont toujours écrits et **tous servent** :

| Type          | Quand                                                                                            | Exemple               |
| ------------- | ------------------------------------------------------------------------------------------------ | --------------------- |
| **Correctif** | Corrections ou petits ajustements sur la version publiée, sans nouvelle étape de fonctionnalités | 0.3.0 → 0.3.1 → 0.3.2 |
| **Mineur**    | Une nouvelle étape de fonctionnalités ou de contenu                                              | 0.3.2 → 0.4.0         |
| **Majeur**    | Grand jalon, ou changement qui casse la compatibilité (sauvegardes, formats)                     | 0.13.x → 1.0.0        |

Un nouveau mineur remet le correctif à 0 ; un nouveau majeur remet mineur et correctif à 0.
Le numéro complet (`0.3.1`) apparaît partout : tag Git, release GitHub, jeu, changelog, `package.json`.

## Règle du projet (appliquée systématiquement)

1. **0.x tant que le cœur n'est pas jouable de bout en bout.** 1.0.0 = carrière USA complète.
   En 0.x, les sauvegardes peuvent être cassées par une version mineure (jamais par un correctif).
2. Chaque **étape de fonctionnalités** → +1 mineur. Chaque **lot de correctifs ou d'ajustements** → +1 correctif.
3. Après 0.9 vient 0.10, puis 0.11 : ce sont des nombres, pas des décimales.
4. Majeurs prévus : **1.0.0** = carrière USA · **2.0.0** = international · **3.0.0** = 3D.
   Tout autre majeur doit être justifié (rupture de compatibilité ou jalon de même ampleur).
5. Chaque version publiée : numéro dans `package.json` (source unique, affichée dans le jeu),
   entrée dans `CHANGELOG.md`, tag Git `vX.Y.Z` et release GitHub.
6. `pnpm check` vérifie automatiquement la cohérence version / nom de code / changelog.

## Branches Git

| Branche   | Contenu                      | Versions        |
| --------- | ---------------------------- | --------------- |
| `main`    | Uniquement ce qui est publié | `X.Y.Z`         |
| `develop` | La prochaine étape en cours  | `X.Y.0-broly.N` |

- **Nouvelle étape** : développée sur `develop`, fusionnée dans `main` à la publication (`0.4.0`).
- **Correctif** : fait directement sur `main` (`0.3.1`), publié, puis reporté sur `develop`.
  Ainsi, on peut corriger la version jouable sans attendre la fin de l'étape suivante.

## Versions instables : « Broly »

Tout ce qui n'est pas encore publié (développement, bêta) porte le nom de code **Broly** :

```
0.4.0-broly.1   ← développement de la future 0.4.0, sur develop
0.4.0-broly.2
0.4.0           ← publiée sur main : prend son vrai nom (Kame-Sennin)
```

**Pourquoi Broly ?** C'est littéralement le Super Saiyan « instable » : une puissance immense, qui grandit
sans cesse, et qu'il ne maîtrise pas. Il peut tout détruire d'une seconde à l'autre, ce qui décrit bien une
version de développement. Il est aussi le seul personnage à qui l'on a posé un inhibiteur pour le contenir,
comme les tests que l'on ajoute pour tenir le code. Petit clin d'œil : chez Debian, la branche instable
s'appelle « Sid », du nom de l'enfant de Toy Story qui casse les jouets.

(Écarté : Majin Buu, chaotique mais pas instable au sens propre ; Cell, dont l'instabilité — l'auto-destruction —
n'est qu'un épisode.)

## Noms de code des versions publiées

- **Version mineure** : un personnage, dans l'ordre d'apparition dans le manga Dragon Ball.
- **Correctif** : garde le nom de sa version de base : 0.3.1 et 0.3.2 s'appellent aussi « Umigame ».
  Un nom = un ensemble de fonctionnalités ; les correctifs ne font que le polir. C'est aussi ce que fait
  Debian (12.1, 12.2… restent « Bookworm »), et ça évite d'épuiser les personnages sur de petits correctifs.
- **Version majeure (X.0)** : un nom emblématique réservé.

### Versions majeures

| Version | Nom          |
| ------- | ------------ |
| 1.0     | Shenron      |
| 2.0     | Kaio         |
| 3.0     | Super Saiyan |
| 4.0     | Genkidama    |

### Versions mineures (ordre d'apparition, à compléter au fil du projet)

| Version | Nom         |     | Version | Nom             |
| ------- | ----------- | --- | ------- | --------------- |
| 0.1     | Goku        |     | 0.8     | Chi-Chi         |
| 0.2     | Bulma       |     | 0.9     | Gyumao          |
| 0.3     | Umigame     |     | 0.10    | Pilaf           |
| 0.4     | Kame-Sennin |     | 0.11    | Shu             |
| 0.5     | Oolong      |     | 0.12    | Mai             |
| 0.6     | Yamcha      |     | 0.13    | Krillin         |
| 0.7     | Puar        |     | 1.1     | Lunch           |
|         |             |     | 1.2     | Nam             |
|         |             |     | 1.3     | Jackie Chun     |
|         |             |     | 2.1     | Ranfan          |
|         |             |     | 2.2     | Giran           |
|         |             |     | 2.3     | Bacterian       |
|         |             |     | 2.4     | Colonel Silver  |
|         |             |     | 2.5     | Général White   |
|         |             |     | 2.6     | Murasaki        |
|         |             |     | 2.7     | Hatchan         |
|         |             |     | 2.8     | Général Blue    |
|         |             |     | 2.9     | Arale           |
|         |             |     | 2.10    | Upa             |
|         |             |     | 2.11    | Bora            |
|         |             |     | 2.12    | Tao Pai Pai     |
|         |             |     | 2.13    | Karin           |
|         |             |     | 2.14    | Baba la voyante |

Les versions suivantes continueront la liste (ordre approximatif, à vérifier au moment de nommer) :
Colonel Silver, Général White, Murasaki, Hatchan, Général Blue, Arale, Upa, Bora, Tao Pai Pai, Karin,
Baba la voyante, Dracula Man, Tenshinhan, Chaozu, Piccolo Daimaô, Tambourine, Cymbale, Yajirobe,
Kami-sama, Mr. Popo, Piccolo, Raditz, Gohan, Nappa, Vegeta, Freezer, Trunks, C-18, Cell, Buu…

Un personnage déjà utilisé ne peut pas revenir.

## CHANGELOG

Format _Keep a Changelog_, dans `CHANGELOG.md` :

```md
## [0.3.0] « Umigame » — 2026-10-20

### Ajouté

### Modifié

### Corrigé

### Supprimé
```

Une section `## [Non publié] « Broly »` en haut accumule les changements en cours.

## Procédure de publication

**Nouvelle étape (mineur)**

1. Sur `develop` : `"version": "X.Y.0-broly.N"`, `"hardwood.codename": "Broly"` ; les changements s'accumulent
   dans `## [Non publié] « Broly »` du changelog.
2. À la publication : version `X.Y.0` et nom de code du tableau ; la section « Non publié » devient
   `## [X.Y.0] « Nom » — AAAA-MM-JJ`.
3. `pnpm check` et `pnpm build` passent.
4. Commit `release: vX.Y.0 « Nom »`, fusion dans `main`, tag `vX.Y.0`, push, release GitHub.

**Correctif**

1. Sur `main` : corrections, version `X.Y.Z+1`, même nom de code, entrée `## [X.Y.Z+1] « Nom » — date`
   (sections Corrigé / Modifié).
2. `pnpm check` et `pnpm build` passent.
3. Commit `release: vX.Y.Z+1 « Nom »`, tag, push, release GitHub ; report sur `develop`.
