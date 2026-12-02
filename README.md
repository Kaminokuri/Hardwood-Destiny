<div align="center">

# 🏀 Hardwood Destiny

**Écris ta légende du basketball.**

De 14 ans à la retraite, une carrière de basketteur racontée choix après choix :<br>
ton premier club, le lycée américain ou le centre de formation, la draft, la NBA ou l'Europe, les
sélections nationales… et ce que tu laisseras derrière toi.

Jouable en **français** et en **anglais** · sur ordinateur, tablette et téléphone · une seule
sauvegarde, chaque choix est définitif.

[Nouveautés](CHANGELOG.md) · [Feuille de route](ROADMAP.md) · [Game design](docs/GAME_DESIGN.md)

<img src="docs/screenshots/jeu.png" alt="Une saison en cours : la fiche du joueur à gauche, la carte de choix à droite" width="860">

</div>

## Aperçu

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/creation.png" alt="Création du joueur"><br><sub><b>Création</b> : nationalité, poste, origine, adolescence, entourage et rêve de gosse.</sub></td>
    <td width="50%"><img src="docs/screenshots/nature.png" alt="Choix de la nature du joueur"><br><sub><b>Ta nature</b> : la gâchette, le besogneux, le général ou le soliste.</sub></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/evenement.png" alt="Une carte de choix"><br><sub><b>Les choix</b> : une situation, quelques options, et l'esprit du choix quand il touche ta nature.</sub></td>
    <td><img src="docs/screenshots/resultat.png" alt="Le résultat d'un choix"><br><sub><b>Le résultat</b> : ce qui a pesé, et ses effets sur ta carrière.</sub></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/bilan.png" alt="Le bilan de la saison"><br><sub><b>Le bilan</b> : chiffres, objectif du coach, compétitions, courses aux récompenses.</sub></td>
    <td><img src="docs/screenshots/mercato.png" alt="Le mercato"><br><sub><b>Le mercato</b> : salaire, durée, ambition de l'équipe et rôle prévu.</sub></td>
  </tr>
</table>

<sub>Captures prises automatiquement à chaque envoi sur `main` et `develop`, sur une carrière
reproductible (voir [`tools/screenshots.mjs`](tools/screenshots.mjs)).</sub>

## Le jeu

**Deux parcours complets**

- 🇺🇸 **États-Unis** : lycée (recrutement, scolarité, circuit AAU), université (179 programmes NCAA,
  March Madness, transfer portal), draft et G League, puis la NBA.
- 🇫🇷 **France** : club amateur, Pôle Espoirs, carrefour des 15 ans (INSEP, centre de formation,
  prep school américaine), Espoirs, premier contrat pro, puis Betclic ÉLITE, coupes d'Europe et
  grands clubs étrangers, dans un monde des ligues qui évolue. La NBA reste accessible.

**Une carrière qui se raconte**

- Un ou deux événements par saison, puis le bilan : le rythme d'une vraie carrière.
- Ta **nature**, choisie au premier match, rend certains choix plus naturels que d'autres.
- **Moments décisifs** (dernière possession, lancers francs, stop défensif), playoffs, titres,
  récompenses, sélections nationales jusqu'aux Jeux olympiques.
- Contrats, transferts, sponsors, blessures, déclin, retraite et épilogue.
- **367 événements** narratifs, en français et en anglais.

**Et autour** : vestiaire des légendes (toutes tes carrières, avec leur fiche détaillée), quêtes et
séries de jours joués, boutique d'avantages, 45 badges jusqu'au Platine, carte de fin de carrière à
partager.

## Inspiration

Hardwood Destiny est **inspiré du jeu de football [Destiny Eleven](https://destinyeleven.com)**,
dont il reprend l'idée d'une carrière racontée en choix, saison après saison, adaptée ici au
basket.

Tout ce qui compose Hardwood Destiny lui est propre : le code, les textes, les graphismes, les
données et les réglages ont été écrits pour ce projet. Aucun code, texte, image ou élément
graphique de Destiny Eleven n'est réutilisé.

## Démarrer

Prérequis : Node.js 22+ et pnpm (`corepack enable pnpm`).

```bash
pnpm install
pnpm dev        # lance le jeu sur http://localhost:5173
```

| Commande           | Rôle                                                  |
| ------------------ | ----------------------------------------------------- |
| `pnpm dev`         | Jeu en développement                                  |
| `pnpm dev:mobile`  | Idem, accessible depuis un téléphone du même réseau   |
| `pnpm check`       | Lint, types et tests (ce que vérifie GitHub)          |
| `pnpm build`       | Version publiable dans `apps/web/dist`                |
| `pnpm screenshots` | Captures du README (après `pnpm build`)               |
| `pnpm balance`     | Simulation d'équilibre ([réglages](docs/BALANCE.md))  |
| `pnpm logos`       | Logos allégés et liste des logos manquants (en local) |

**Sur un téléphone** : connecte-le au même Wi-Fi, lance `pnpm dev:mobile` et ouvre l'adresse
« Network » affichée (par exemple `http://192.168.1.80:5173/`).

**En ligne** : `pnpm build` produit un site statique dans `apps/web/dist`, à copier sur n'importe
quel hébergement. Aucune base de données : les sauvegardes restent dans le navigateur du joueur.

## Logos

Les logos officiels des équipes sont des marques protégées : ils ne sont **pas fournis** avec le
dépôt. Sans eux, le jeu affiche un écusson aux couleurs de l'équipe, avec ses initiales (c'est ce
que montrent les captures). Pour un usage personnel, des logos peuvent être déposés localement dans
`packages/data/packs/real/logos/` (ignoré par Git), puis préparés avec `pnpm logos`.

## Organisation

| Dossier            | Contenu                                                                                                                                                                                                   |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `packages/engine`  | Moteur de simulation, sans dépendance d'affichage                                                                                                                                                         |
| `packages/data`    | Données par pays (lieux, noms, clubs, lycées, universités), marques, équilibre                                                                                                                            |
| `packages/content` | Événements et textes (YAML) en français et en anglais, simulations d'équilibre                                                                                                                            |
| `apps/web`         | Interface React : écrans, composants, sauvegarde, styles                                                                                                                                                  |
| `docs/`            | [Architecture](docs/ARCHITECTURE.md), [données](docs/DATA_MODEL.md), [game design](docs/GAME_DESIGN.md), [équilibrage](docs/BALANCE.md), [contenu](docs/CONTENT_GUIDE.md), [versions](docs/VERSIONING.md) |

## Versions

Numérotation `MAJEUR.MINEUR.CORRECTIF`, avec un nom de code Dragon Ball par version
([règles](docs/VERSIONING.md)). `main` porte la dernière version publiée, `develop` prépare la
suivante (versions « Broly »).

## Droits

© Mathéo Fauvel. Tous droits réservés : le code source est consultable, mais ne peut pas être
réutilisé ni redistribué sans autorisation. Les noms d'équipes, de compétitions et de marques
appartiennent à leurs détenteurs respectifs.
