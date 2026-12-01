# Modèle de données

Toutes les structures sont définies en schémas Zod (types TypeScript générés automatiquement).
Les montants sont en dollars US entiers, les tailles en centimètres, les poids en kilogrammes.
Les dates de jeu sont exprimées en **saison + étape** (ex. `2027-28 / regular_season / semaine 6`).

## GameState (la partie en cours = la sauvegarde)

```ts
interface GameState {
  meta: { gameVersion: string; schemaVersion: number; createdAt: string; mode: 'ironman' };
  rng: { seed: string; cursor: number };
  clock: { season: string; stage: SeasonStage; week: number; turnNumber: number };
  phase: CareerPhase; // high_school | ncaa | g_league | nba | retired | …
  player: Player;
  finances: Finances;
  career: CareerRecord;
  story: StoryState; // arcs narratifs en cours, cooldowns, historique des événements
  objectives: Objective[]; // objectifs actifs
  characters: Character[]; // personnages récurrents (coach, agent, rival…)
  pendingTurn?: Turn; // tour en attente de choix (garantit l'Ironman)
}
```

## Player

```ts
interface Player {
  identity: {
    firstName: string;
    lastName: string;
    nickname?: string;
    sex: 'male'; // 'female' prévu (WNBA)
    nationality: CountryCode; // 'US' en V1
    birthDate: string; // 2011-2012 pour un départ à 14 ans en 2026-27
    birthPlace: { region: string; cityId: string }; // tiré au hasard, pondéré par la population
    homeRegion: string; // région où il grandit → lycées proches, recrutement local
    hand: 'right' | 'left'; // tirée au hasard (~10 % de gauchers)
    jerseyNumber?: number;
    background: FamilyBackground; // modeste / classe moyenne / aisé
    lifestyle: Lifestyle; // rat de salle, streetballer, studieux, showman, insouciant
    entourage: Entourage; // parents présents, mère seule, grand frère ancien joueur, coach AAU, famille distante
  };
  position: { primary: Position; secondary?: Position }; // PG SG SF PF C
  body: {
    heightCm: number;
    wingspanCm: number;
    weightKg: number;
    standingReachCm: number;
  }; // recalculé à partir de hidden.genetics et de l'âge (voir engine/src/player/growth.ts)
  attributes: {
    // 0-99
    // tir
    closeShot: number;
    midRange: number;
    threePoint: number;
    freeThrow: number;
    // attaque
    finishing: number;
    dunk: number;
    ballHandling: number;
    passing: number;
    postMoves: number;
    // défense
    perimeterD: number;
    interiorD: number;
    steal: number;
    block: number;
    // rebond
    offReb: number;
    defReb: number;
    // physique
    speed: number;
    acceleration: number;
    vertical: number;
    strength: number;
    stamina: number;
    // mental
    basketballIQ: number;
    composure: number;
    workEthic: number;
    leadership: number;
    // (prévu : ego)
  };
  hidden: {
    genetics: {
      adultHeightCm: number; // taille adulte « génétique »
      maturityOffset: number; // avance (<0) ou retard (>0) de croissance, en années
      wingspanRatio: number; // envergure / taille
      frameBmiOffset: number; // ossature
    };
    potential: number;
    injuryProneness: number;
    clutchGene: number;
  };
  status: {
    health: number; // 0-100
    injuries: Injury[];
    fatigue: number;
    morale: number;
    form: number;
    reputation: number; // notoriété sportive
    popularity: number; // notoriété publique (réseaux, médias) → sponsors
  };
  overall(): number; // calculé selon le poste
}
```

## Données par nation

Chaque nation jouable a son dossier `data/nations/<code>/` :

- `names.json` : prénoms et noms groupés par origine, avec la répartition des origines par grande région.
  L'origine sert seulement à garder des combinaisons plausibles ; elle n'est ni stockée ni affichée.
- `places.json` : régions (États…) et villes, avec leur population.
- plus tard : `pathway.json`, le système de formation (lycée → NCAA → draft aux États-Unis ; centre de
  formation → équipe pro en Europe…).

Le registre `data/nations/nations.json` liste les nations affichées à la création et celles qui sont jouables.

## Personnes réelles et personnages

On n'affiche que le joueur et **un** autre personnage à la fois. Ce personnage porte un **vrai nom**,
cohérent avec l'équipe et la saison en cours : un joueur ou un membre du staff de l'équipe, ou un véritable
agent NBA. Toutes ces personnes sont dans des fichiers de données séparés (`data/nations/<pays>/people.json`), avec leur rattachement.

```ts
interface Person {                  // data/nations/<pays>/people.json — aucune donnée de jeu dans le pack de noms
  id: PersonId                      // 'p.rich-paul'
  kind: 'player' | 'staff' | 'agent' | 'executive' | 'media'
  birthYear?: number                // sert à exclure les mineurs et à gérer les retraites
  affiliations: Array<{
    season: string                  // '2026-27'
    teamId?: TeamId                 // absent pour un agent
    agencyId?: string               // 'agency.klutch'
    role: 'head_coach' | 'assistant_coach' | 'gm' | 'trainer' | 'player' | 'agent' | …
    position?: Position             // pour un joueur
  }>
  traits?: string[]                 // exigeant, pédagogue, dur en négociation… (données de jeu)
}
// le nom affiché est dans packs/real/people.json : { 'p.rich-paul': { first: 'Rich', last: 'Paul' } }

interface Character {               // dans la partie : la relation du joueur avec une personne
  personId?: PersonId               // personne réelle
  generated?: { first: string; last: string }   // repli fictif (voir règles ci-dessous)
  role: 'coach' | 'agent' | 'rival' | 'teammate' | 'mentor' | 'parent' | 'trainer' | …
  relation: number                  // -100 à +100
  teamId?: TeamId
}
```

**Règles de choix du personnage affiché**

1. On cherche une personne réelle rattachée à l'équipe du joueur **pour la saison en cours** et au rôle demandé
   par l'événement (coach, coéquipier, préparateur…).
2. **Pas de mineurs réels** : les lycéens (nés vers 2008-2012) sont des enfants, donc les coéquipiers et rivaux
   au lycée sont fictifs. Le staff adulte des lycées (coachs) peut être réel. Un joueur réel n'est utilisable
   qu'à partir de ses 18 ans.
3. **Saisons futures** : au-delà de la dernière saison saisie, le moteur fait vivre les personnes réelles
   (vieillissement, retraite, changements d'équipe probables). Quand aucune personne réelle ne convient,
   il utilise un nom fictif généré, marqué comme tel dans les données.
4. Les parents et proches du joueur sont toujours fictifs.

## Équipes, ligues, règles

```ts
interface Team {
  id: TeamId                        // 'nba.bos', 'ncaa.duke', 'hs.montverde'
  level: 'high_school' | 'ncaa' | 'g_league' | 'nba'
  leagueId: LeagueId; conferenceId?: string; division?: string
  location: { city: CityId; state: UsStateCode }
  prestige: number                  // 0-100
  strengthBySeason?: Record<string, number>   // niveau de l'équipe, simulé ensuite
  style: 'pace' | 'halfcourt' | 'defense' | 'three_heavy' | …
  colors: { primary: string; secondary: string }
  apparelBrand?: BrandId
  affiliateId?: TeamId              // équipe G League ↔ NBA
  tags?: string[]                   // 'blue_blood', 'prep_powerhouse', 'hbcu'…
}
// les noms sont dans packs/real : { 'nba.bos': { name: 'Celtics', city: 'Boston', short: 'BOS' } }

interface League {
  id: LeagueId; level: Team['level']; sex: 'male' | 'female'
  seasonStructure: SeasonStage[]    // preseason, regular_season, conf_tournament, playoffs, offseason…
  eligibility: EligibilityRule[]    // âge minimum, années après le lycée, statut amateur…
  rulesBySeason: Record<string, LeagueRules>   // plafond salarial, échelle rookie, minimum, etc.
}
```

## Saisons, matchs, statistiques

```ts
interface SeasonRecord {
  season: string; teamId: TeamId; level: Team['level']
  role: 'bench' | 'rotation' | 'sixth_man' | 'starter' | 'star' | 'franchise'
  games: number; starts: number; minutes: number
  totals: StatLine                  // pts, reb (off/def), ast, stl, blk, tov, fgm/a, 3pm/a, ftm/a, pf
  teamResult: { wins: number; losses: number; seed?: number; playoffRound?: string; champion?: boolean }
  awards: AwardId[]
  keyMoments: MomentResult[]        // moments décisifs joués
}

interface Moment {                  // choix en cours de match
  gameId: string; context: { quarter: number; clock: string; score: [number, number]; stakes: 'regular' | 'rivalry' | 'playoff' | 'final' }
  options: 4 options               // prendre le tir, passer, driver, provoquer la faute…
}
```

## Argent

```ts
interface Finances {
  cash: number;
  income: FinanceEntry[]; // salaire, NIL, bonus, sponsors, investissements
  expenses: RecurringExpense[]; // coach perso, kiné, nutrition, logement, famille, train de vie
  assets: Asset[]; // voiture, maison, placements
  agentFeePct: number;
  taxRateEstimate: number;
}
```

## Contrats

```ts
interface Contract {
  id: string;
  kind:
    | 'hs_nil'
    | 'ncaa_scholarship'
    | 'ncaa_nil'
    | 'ncaa_revenue_share'
    | 'g_league'
    | 'two_way'
    | 'exhibit_10'
    | 'rookie_scale'
    | 'second_round'
    | 'minimum'
    | 'standard'
    | 'max'
    | 'supermax'
    | 'extension';
  teamId: TeamId;
  startSeason: string;
  years: number;
  salaryByYear: number[];
  options?: { year: number; type: 'team' | 'player' }[];
  guaranteed: number;
  clauses?: ('no_trade' | 'trade_kicker' | 'incentives')[];
}
```

## Sponsors

```ts
interface Brand { id: BrandId; category: ('shoes' | 'apparel' | 'drink' | 'tech' | …)[]; prestige: number; aauCircuit?: string }

interface SponsorDeal {
  id: string; brandId: BrandId
  tier: 'gear' | 'endorsement' | 'featured' | 'signature_shoe'
  startSeason: string; years: number
  annualValue: number; royaltyPct?: number
  obligations: { eventsPerYear: number; socialPosts: number }
  clauses: ('exclusivity' | 'morality' | 'performance_bonus')[]
}
```

## Objectifs, défis, succès

```ts
interface Objective {
  // dans la partie en cours
  id: string;
  source: 'coach' | 'self' | 'agent' | 'sponsor' | 'family';
  goal: Condition; // ex. moyenne ≥ 15 pts, faire partie de la rotation, ne pas se blesser
  deadline: { season: string; stage: SeasonStage };
  reward: Effect[];
  penalty?: Effect[];
}

interface Achievement {
  // persistant, entre les parties
  id: string;
  tier: 'bronze' | 'silver' | 'gold' | 'legendary';
  condition: Condition;
  hidden?: boolean;
}
```

## Événements (contenu)

```ts
interface EventDefinition {
  id: string;
  phase: CareerPhase | CareerPhase[];
  when?: Condition; // saison, étape, âge, attributs, argent, relation…
  weight: number;
  rarity: 'common' | 'uncommon' | 'rare' | 'legendary';
  once?: boolean;
  cooldownTurns?: number;
  arc?: { id: string; step: number }; // événement faisant partie d'une histoire en plusieurs épisodes
  scene: Scene;
  options: [OptionDef, OptionDef, OptionDef, OptionDef];
}

interface OptionDef {
  id: 'a' | 'b' | 'c' | 'd';
  requires?: Condition; // sinon option grisée, avec la raison affichée
  cost?: { money?: number; energy?: number };
  check?: { attrs: Record<AttrId, number>; difficulty: number }; // test de réussite
  effects?: Effect[];
  onSuccess?: Effect[];
  onFailure?: Effect[];
  delayed?: { afterTurns: number; eventId: string }; // conséquence différée
}
```

## Historique et legacy

```ts
interface CareerRecord {
  seasons: SeasonRecord[];
  contracts: Contract[];
  deals: SponsorDeal[];
  draft?: { year: number; round: number; pick: number; teamId: TeamId } | 'undrafted';
  recruiting?: { stars: number; nationalRank: number; offers: TeamId[]; committed?: TeamId };
  log: TurnLogEntry[]; // chaque choix et son résultat → récapitulatif de fin
  legacy: { score: number; allTimeRank?: number; hallOfFame?: boolean };
}
```
