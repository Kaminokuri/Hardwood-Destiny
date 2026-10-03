# Direction artistique — « Arena Night »

Choisie pour la refonte 1.1 « Lunch » parmi quatre pistes (Arena Night, Playground, Retro Hardwood,
Broadcast), comparées dans [directions.html](directions.html).

## Intention

Une salle NBA plongée dans le noir, un projecteur sur le parquet, l'or des trophées. Spectaculaire mais
lisible, fidèle à la vidéo de référence, et le chemin le plus direct vers le rendu 3D low-poly.

## Palette (jetons dans `apps/web/src/styles/tokens.css`)

| Rôle                  | Jetons                                        | Valeurs                     |
| --------------------- | --------------------------------------------- | --------------------------- |
| Nuit de match         | `--night-950` → `--night-500`, `--night-line` | `#07040f` → `#352869`       |
| Parquet en érable     | `--court`, `--court-dark`, `--court-line`     | `#c98a4b`, `#9c6634`, crème |
| Rouge (marquoir)      | `--red`, `--red-dark`                         | `#e03a3e`, `#a3262a`        |
| Or (trophées, action) | `--gold`, `--gold-dark`, `--gold-light`       | `#ffc72c`, `#b38714`        |
| Encre                 | `--ink`, `--ink-soft`, `--ink-muted`          | blanc → `#9389b5`           |
| États                 | `--color-good`, `--color-bad`, `--color-info` | vert, rouge clair, bleu     |
| Lumière               | `--spotlight`, `--haze`                       | projecteur, brume de foule  |

## Typographie

- **Barlow Condensed** 600 / 800 / 900 : titres, marquoir, options, chiffres (majuscules, interlettrage).
- **Barlow** 400 / 600 : narration et textes courants.

## Formes et lumière

- Rayons : `--radius-sm` (6), `--radius` (10), `--radius-lg` (16), `--radius-xl` (22).
- Bouton principal doré qui s'enfonce au clic (`--shadow-press`) ; options en cartes nuit, bordure dorée
  et halo à la sélection (`--glow-gold`).
- Panneaux : `--surface-panel` (écran de la salle posé sur la nuit), ombre `--shadow-card`.
- Fond : salle sombre, foule pointilliste dans la brume, faisceau du projecteur, parquet et cercle central.
- Scènes : projecteur plus ou moins intense selon le lieu, vignettage, ombre au sol des personnages,
  lumière d'ambiance selon l'humeur (tendue, joyeuse, triste, fête).

## Vers la 3D

Le rendu de scène reçoit un `SceneDescriptor` du moteur (lieu, ambiance, personnages, morphologie). Le
rendu 3D reprendra cette direction : salles low-poly éclairées par un projecteur, personnages « jouets »
proportionnés, parquet brillant, mêmes jetons de couleur pour les matériaux et l'interface.
