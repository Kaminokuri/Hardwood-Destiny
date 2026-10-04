# Réglages d'équilibre (difficulté)

Tous les réglages de difficulté du jeu sont dans **`packages/data/balance/balance.json`**. Chaque section y a
un champ `_aide` qui explique ses valeurs. Le fichier est vérifié au chargement : une valeur hors limites
produit une erreur claire au lieu de casser le jeu.

## Régler la difficulté

1. Modifier une valeur dans `balance.json`.
2. Lancer la simulation d'équilibre :

   ```bash
   pnpm balance
   ```

   Elle joue des carrières complètes avec deux profils (un joueur qui choisit au hasard, et un « bon
   joueur » qui privilégie les options favorables, la progression, les meilleurs programmes et les
   contrats), puis affiche, pour chaque grand jalon, la fréquence obtenue et la cible :
   ✓ dans la cible, ↑ trop rare, ↓ trop fréquent. `BALANCE_N=3000 pnpm balance` pour plus de précision.

3. Lancer `pnpm check` : certains tests vérifient que l'équilibre reste dans des bornes raisonnables.

## Principe directeur

Les grands accomplissements restent difficiles et méritants, mais un joueur qui fait de bons choix a une
vraie chance de vivre une carrière exceptionnelle (environ une carrière sur trois avec All-Star et
sélection senior). Le hasard seul y mène rarement. Une carrière ratée reste agréable : G League, étranger,
plan B et points de carrière à chaque étape.

Fréquence de chaque quête : `BALANCE_FILE=packages/content/balance/quests.sim.ts pnpm balance`.

## Les leviers

| Section         | Effet principal                                                                                          |
| --------------- | -------------------------------------------------------------------------------------------------------- |
| `progression`   | Vitesse de progression, potentiel caché, poids des choix, encadrement, courbe selon l'âge                |
| `recruiting`    | Étoiles du recrutement (donc offres universitaires)                                                      |
| `draft`         | Projection et rang à la draft (loterie, premier tour, second tour)                                       |
| `roles`         | Rôles dans l'équipe (star, titulaire, rotation), à tous les niveaux                                      |
| `nba`           | Profondeur des effectifs NBA, poids d'un bon joueur sur les victoires, force des adversaires en playoffs |
| `awards`        | Seuils des distinctions NBA                                                                              |
| `legacy`        | Score d'héritage du Hall of Fame                                                                         |
| `gLeague`       | Intérêt des équipes NBA, niveau minimum pour un contrat NBA                                              |
| `international` | Sélections Team USA (jeunes et seniors)                                                                  |
| `shop`          | Prix de la boutique (jetons) et force des avantages de carrière                                          |
| `targets`       | Cibles affichées par `pnpm balance` (n'agissent pas sur le jeu)                                          |

Le levier le plus fort est `progression.potentialFromChoices` : chaque progression obtenue par un choix
relève aussi le potentiel caché du joueur. C'est lui qui sépare un joueur qui travaille bien d'un joueur
qui laisse faire le hasard.

## Comparer les nations (2.0)

`BALANCE_FILE=packages/content/balance/nations.sim.ts pnpm balance` joue des carrières françaises et
américaines (profils « au hasard » et « bon joueur ») et compare les grands jalons communs : contrat pro,
titulaire au plus haut niveau, titres, draft, NBA, sélections, médailles, légende, carrière marquante,
moments forts et badges. Les cibles validées sont les entrées `nation_fr_…` et `nation_us_…` de `targets`.
`BALANCE_NATIONS=FR` limite la simulation à une nation ; `BALANCE_NATION=FR pnpm balance` mesure les jalons
propres au parcours français.

Leviers du parcours européen (section `france`) : `youthTrust` et `youthBonusPerYear` (place des jeunes
jusqu'à 23 ans), `rosterOffset` et `proContractMargin` (exigence des clubs), `starImpact` (poids d'une star
sur les résultats), `awardMargin` et `cupDifficulty` (distinctions et coupes d'Europe), `draftExposure`,
`rightsOverall`, `freeAgentOverall` et `freeAgentMaxAge` (voies vers la NBA) ; section `international.fr`
pour l'équipe de France.
