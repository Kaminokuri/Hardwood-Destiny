# Gestion des versions

## Format : `MAJEUR.MINEUR.CORRECTIF` (Semantic Versioning)

| Type          | Quand                                                                        | Exemple       |
| ------------- | ---------------------------------------------------------------------------- | ------------- |
| **Correctif** | Uniquement des corrections de bugs, aucune nouvelle fonctionnalité           | 1.4.0 → 1.4.1 |
| **Mineur**    | Une nouvelle fonctionnalité ou du nouveau contenu, sauvegardes compatibles   | 1.4.1 → 1.5.0 |
| **Majeur**    | Grand jalon, ou changement qui casse la compatibilité (sauvegardes, formats) | 1.9.0 → 2.0.0 |

Dans la vie de tous les jours, on dit « la 1.5 » ; le `.0` final est implicite.

## Règle du projet (appliquée systématiquement)

1. **0.x tant que le cœur n'est pas jouable de bout en bout.** 1.0 = carrière USA complète.
   En 0.x, les sauvegardes peuvent être cassées d'une version à l'autre.
2. Chaque **livraison de fonctionnalité** → +1 mineur. Chaque **livraison de correctifs seuls** → +1 correctif.
3. Après 0.9 vient 0.10, puis 0.11 : ce sont des nombres, pas des décimales.
4. Majeurs prévus : **1.0** = carrière USA · **2.0** = international · **3.0** = 3D.
   Tout autre majeur doit être justifié (rupture de compatibilité ou jalon de même ampleur).
5. Chaque version publiée : numéro mis à jour dans `package.json` (source unique, affichée dans le jeu),
   entrée dans `CHANGELOG.md`, tag Git `vX.Y.Z`.

## Versions instables : « Broly »

Tout ce qui n'est pas encore publié (développement, bêta) porte le nom de code **Broly** :

```
0.3.0-broly.1   ← développement de la future 0.3
0.3.0-broly.2
0.3.0           ← publiée : prend son vrai nom (Oolong)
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
- **Correctif** : garde le nom de sa version (1.4.2 = même nom que 1.4).
- **Version majeure (X.0)** : un nom emblématique réservé.

### Versions majeures

| Version | Nom          |
| ------- | ------------ |
| 1.0     | Shenron      |
| 2.0     | Kaio         |
| 3.0     | Super Saiyan |

### Versions mineures (ordre d'apparition, à compléter au fil du projet)

| Version | Nom         |     | Version | Nom     |
| ------- | ----------- | --- | ------- | ------- |
| 0.1     | Goku        |     | 0.8     | Chi-Chi |
| 0.2     | Bulma       |     | 0.9     | Gyumao  |
| 0.3     | Umigame     |     | 0.10    | Pilaf   |
| 0.4     | Kame-Sennin |     | 0.11    | Shu     |
| 0.5     | Oolong      |     | 0.12    | Mai     |
| 0.6     | Yamcha      |     | 1.1     | Krillin |
| 0.7     | Puar        |     | 1.2     | Lunch   |

Les versions suivantes continueront la liste (ordre approximatif, à vérifier au moment de nommer) :
Nam, Jackie Chun, Ranfan, Giran, Bacterian, Général Blue, Arale, Upa, Bora, Tao Pai Pai, Karin,
Baba la voyante, Tenshinhan, Chaozu, Piccolo Daimaô, Tambourine, Yajirobe, Kami-sama, Mr. Popo, Piccolo,
Raditz, Gohan, Nappa, Vegeta, Freezer, Trunks, C-18, Cell, Buu…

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

1. Pendant le développement : `package.json` racine → `"version": "X.Y.0-broly.N"`, `"hardwood.codename": "Broly"` ;
   les changements s'accumulent dans `## [Non publié] « Broly »` du changelog.
2. À la publication : version `X.Y.Z` et nom de code de la version (tableau ci-dessus) dans `package.json` ;
   la section « Non publié » devient `## [X.Y.Z] « Nom » — AAAA-MM-JJ`.
3. `pnpm check` et `pnpm build` passent.
4. Commit `release: vX.Y.Z « Nom »`, tag `vX.Y.Z`, push de la branche et du tag.
