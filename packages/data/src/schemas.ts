import { z } from 'zod';

const HexColor = z.string().regex(/^#[0-9A-F]{6}$/, 'Couleur attendue au format #RRGGBB');

/** Métadonnées obligatoires de tout fichier de données : on sait d'où il vient et quand le mettre à jour. */
export const DatasetMetaSchema = z.object({
  season: z.string().regex(/^\d{4}-\d{2}$/),
  sources: z.array(z.string()).min(1),
  updatedAt: z.string(),
  notes: z.string().optional(),
});

/** « euro » : club professionnel européen (championnats français, EuroLeague…). */
export const TeamLevelSchema = z.enum(['high_school', 'ncaa', 'g_league', 'nba', 'euro']);
export type TeamLevel = z.infer<typeof TeamLevelSchema>;

/** Identifiant d'équipe : « niveau.code », ex. « nba.bos ». Aucune donnée de nom ici. */
export const TeamIdSchema = z.string().regex(/^[a-z_]+\.[a-z0-9_-]+$/);

export const TeamSchema = z.object({
  id: TeamIdSchema,
  level: TeamLevelSchema,
  leagueId: z.string(),
  conferenceId: z.string().optional(),
  divisionId: z.string().optional(),
  location: z.object({
    country: z.string().length(2),
    /** État américain, province canadienne… (code). */
    region: z.string(),
    /** Ville (identifiant de data/nations/<pays>/places.json), si elle y figure. */
    cityId: z.string().optional(),
  }),
  colors: z.object({ primary: HexColor, secondary: HexColor }),
  affiliateId: TeamIdSchema.optional(),
  tags: z.array(z.string()).optional(),
  /** Taille du marché médiatique (1 : petit, 3 : très grand), pour les sponsors. */
  market: z.number().int().min(1).max(3).optional(),
  /** Clubs européens : force de base de l'équipe (échelle des attributs, 0-99). */
  strength: z.number().int().min(0).max(99).optional(),
  /** Clubs européens : qualité du centre de formation (0-99). */
  academy: z.number().int().min(0).max(99).optional(),
  /** Clubs européens : coupe d'Europe disputée la saison du fichier. */
  cup: z.enum(['euroleague', 'eurocup', 'bcl', 'fiba_europe_cup']).optional(),
});
export type Team = z.infer<typeof TeamSchema>;

export const TeamsFileSchema = z.object({
  meta: DatasetMetaSchema,
  teams: z.array(TeamSchema),
});

/** Personne réelle (joueur, staff, agent…) et ses rattachements par saison. Nom dans le pack. */
export const PersonSchema = z.object({
  id: z.string().regex(/^p\.[a-z0-9-]+$/),
  kind: z.enum(['player', 'staff', 'agent', 'executive', 'media']),
  birthYear: z.number().int().optional(),
  affiliations: z.array(
    z.object({
      season: z.string().regex(/^\d{4}-\d{2}$/),
      teamId: TeamIdSchema.optional(),
      agencyId: z.string().optional(),
      role: z.string(),
      position: z.enum(['PG', 'SG', 'SF', 'PF', 'C']).optional(),
    }),
  ),
  traits: z.array(z.string()).optional(),
});
export type Person = z.infer<typeof PersonSchema>;

export const PeopleFileSchema = z.object({
  meta: DatasetMetaSchema,
  people: z.array(PersonSchema),
});

/** Pack de noms : tout ce qui est un nom propre réel, isolé pour pouvoir être remplacé. */
/** Catégories de sponsors : un seul contrat actif par catégorie. */
export const SponsorCategorySchema = z.enum([
  'shoes',
  'drink',
  'tech',
  'gaming',
  'auto',
  'insurance',
  'luxury',
]);
export type SponsorCategory = z.infer<typeof SponsorCategorySchema>;

/** Marque partenaire (nom dans le pack de noms). */
export const BrandSchema = z.object({
  id: z.string().regex(/^brand\.[a-z0-9_]+$/),
  category: SponsorCategorySchema,
  /** Prestige : une marque d'élite ne s'intéresse qu'aux joueurs très populaires. */
  tier: z.enum(['elite', 'major', 'challenger']),
  /** Image recherchée : classique (stricte sur les scandales), street, ou tape-à-l'œil. */
  style: z.enum(['classic', 'street', 'flashy']),
  /** Popularité minimale (0-100) pour recevoir une offre. */
  minAppeal: z.number().min(0).max(100),
  /** Générosité par rapport au marché (1 = prix du marché). */
  payFactor: z.number().positive(),
  /** Marchés où la marque recrute des joueurs (« US », « EU ») ; absent = partout. */
  markets: z.array(z.enum(['US', 'EU'])).optional(),
  /** La marque propose des modèles signature. */
  signature: z.boolean().default(false),
});
export type Brand = z.infer<typeof BrandSchema>;

export const BrandsFileSchema = z.object({
  meta: DatasetMetaSchema,
  brands: z.array(BrandSchema),
});

export const NamePackSchema = z.object({
  meta: z.object({ id: z.string(), label: z.string() }),
  leagues: z.record(z.string(), z.object({ name: z.string(), fullName: z.string() })),
  conferences: z.record(z.string(), z.string()),
  divisions: z.record(z.string(), z.string()),
  teams: z.record(
    z.string(),
    z.object({ city: z.string(), name: z.string(), short: z.string().min(2).max(4) }),
  ),
  people: z.record(z.string(), z.object({ first: z.string(), last: z.string() })),
  schools: z.record(z.string(), z.string()).default({}),
  colleges: z.record(z.string(), z.object({ name: z.string(), mascot: z.string() })).default({}),
  brands: z.record(z.string(), z.string()).default({}),
  /** Salles des clubs (identifiant du club → nom de la salle). */
  venues: z.record(z.string(), z.string()).default({}),
});
export type NamePack = z.infer<typeof NamePackSchema>;

const Weighted = z.object({ name: z.string().min(1), weight: z.number().positive() });

/** Registre des nations proposées à la création. */
export const NationsFileSchema = z.object({
  meta: DatasetMetaSchema,
  nations: z.array(z.object({ code: z.string().length(2), playable: z.boolean() })),
});
export type NationEntry = z.infer<typeof NationsFileSchema>['nations'][number];

/** Lieux d'une nation : régions (États, provinces…) et villes, pondérées par la population. */
export const PlacesFileSchema = z.object({
  meta: DatasetMetaSchema,
  regions: z.array(
    z.object({
      code: z.string().min(1),
      /** Grande région (ex. « south ») : sert aux répartitions démographiques. */
      region: z.string(),
      population: z.number().int().positive(),
      /** Surpondération du lieu de naissance d'un basketteur (vivier du basket), 1 par défaut. */
      basketFactor: z.number().positive().optional(),
      cities: z
        .array(
          z.object({
            id: z.string().regex(/^[a-z0-9]+\.[a-z0-9-]+$/),
            name: z.string(),
            population: z.number().int().positive(),
          }),
        )
        .min(1),
    }),
  ),
});
export type Places = z.infer<typeof PlacesFileSchema>;
export type PlaceRegion = Places['regions'][number];

/** Noms d'une nation, groupés par origine pour garder des combinaisons prénom + nom plausibles. */
export const NamesFileSchema = z.object({
  meta: DatasetMetaSchema,
  originWeightsByRegion: z.record(z.string(), z.record(z.string(), z.number().nonnegative())),
  origins: z.record(
    z.string(),
    z.object({ firstNames: z.array(Weighted).min(1), lastNames: z.array(Weighted).min(1) }),
  ),
});
export type Names = z.infer<typeof NamesFileSchema>;

const Rating = z.number().int().min(0).max(99);

/** Profil d'un programme de basket (lycée ou université). */
export const ProgramProfileSchema = z.object({
  /** Qualité de l'encadrement : vitesse de progression. */
  coaching: Rating,
  /** Visibilité auprès des recruteurs. */
  exposure: Rating,
  /** Niveau de l'équipe et de son calendrier. */
  level: Rating,
  /** Profondeur de l'effectif : concurrence pour le temps de jeu. */
  depth: Rating,
});
export type ProgramProfile = z.infer<typeof ProgramProfileSchema>;

export const HighSchoolSchema = z.object({
  id: z.string().regex(/^hs\.[a-z0-9-]+$/),
  region: z.string(),
  cityId: z.string().optional(),
  type: z.enum(['national_prep', 'private', 'public']),
  profile: ProgramProfileSchema,
  /** Frais de scolarité annuels (USD). */
  tuition: z.number().int().min(0),
});
export type HighSchool = z.infer<typeof HighSchoolSchema>;

export const HighSchoolsFileSchema = z.object({
  meta: DatasetMetaSchema,
  schools: z.array(HighSchoolSchema),
});

export const CollegeTierSchema = z.enum(['power', 'mid_major', 'low_major']);
export type CollegeTier = z.infer<typeof CollegeTierSchema>;

export const CollegeSchema = z.object({
  id: z.string().regex(/^ncaa\.[a-z0-9-]+$/),
  region: z.string(),
  conferenceId: z.string(),
  tier: CollegeTierSchema,
  /** Prestige du programme (0-99) : attire les meilleurs recrues. */
  prestige: z.number().int().min(0).max(99),
  profile: ProgramProfileSchema,
});
export type College = z.infer<typeof CollegeSchema>;

export const CollegesFileSchema = z.object({
  meta: DatasetMetaSchema,
  conferences: z.array(z.object({ id: z.string(), tier: CollegeTierSchema })),
  colleges: z.array(CollegeSchema),
});

const Aide = z.string().optional();

/** Réglages d'équilibre (difficulté) du jeu, éditables sans toucher au code. */
export const BalanceSchema = z.object({
  _aide: Aide,
  progression: z.object({
    _aide: Aide,
    baseGain: z.number().min(0.1).max(2),
    potentialMean: z.number().min(40).max(95),
    potentialSpread: z.number().min(1).max(25),
    potentialMax: z.number().min(60).max(99),
    choiceImpact: z.number().min(0.5).max(8),
    potentialFromChoices: z.number().min(0).max(2),
    ageCurve: z.array(z.object({ maxAge: z.number(), factor: z.number().min(0).max(2) })).min(1),
    coachingWeight: z.number().min(0).max(5),
  }),
  recruiting: z.object({
    _aide: Aide,
    starThresholds: z.array(z.number().min(0).max(100)).length(5),
  }),
  draft: z.object({
    _aide: Aide,
    lottery: z.number(),
    firstRound: z.number(),
    secondRound: z.number(),
  }),
  roles: z.object({ _aide: Aide, star: z.number(), starter: z.number(), rotation: z.number() }),
  nba: z.object({
    _aide: Aide,
    rosterOffset: z.number().min(-10).max(15),
    starImpact: z.number().min(0).max(2),
    playoffOpponentBase: z.number().min(-10).max(10),
    playoffRoundStep: z.number().min(0).max(5),
  }),
  awards: z.object({
    _aide: Aide,
    allStar: z.number(),
    allNba: z.number(),
    mvp: z.number(),
    royPoints: z.number().min(0).max(40),
    dpoy: z.number(),
    sixthManPoints: z.number().min(0).max(40),
  }),
  legacy: z.object({ _aide: Aide, hallOfFame: z.number().min(1) }),
  economy: z.object({
    _aide: Aide,
    eurUsd: z.number().min(0.5).max(2),
    euroSponsorAppeal: z.number().min(-30).max(30),
    euroSponsorFactor: z.number().min(0).max(1),
  }),
  france: z.object({
    _aide: Aide,
    poleOverall: z.number().min(0).max(99),
    u15EliteOverall: z.number().min(0).max(99),
    academyBase: z.number().min(0).max(99),
    academySlope: z.number().min(0).max(1),
    insepOverall: z.number().min(0).max(99),
    prepSchoolOverall: z.number().min(0).max(99),
    rosterOffset: z.number().min(-10).max(15),
    proContractMargin: z.number().min(-10).max(20),
    youthBonusPerYear: z.number().min(0).max(5),
    ncaaOverall: z.number().min(0).max(99),
    rightsOverall: z.number().min(0).max(99),
    freeAgentOverall: z.number().min(0).max(99),
    freeAgentMaxAge: z.number().int().min(20).max(40),
    starImpact: z.number().min(0).max(2),
    youthTrust: z.number().min(0).max(10),
    starCap: z.number().min(1).max(30),
    awardMargin: z.number().min(-20).max(20),
    allStarMargin: z.number().min(0).max(40),
    cupDifficulty: z.number().min(-10).max(10),
    draftExposure: z.number().min(0).max(5),
  }),
  gLeague: z.object({
    _aide: Aide,
    nbaInterestOverall: z.number().min(30).max(99),
    nbaInterestPpg: z.number().min(0).max(60),
    nbaContractMinOverall: z.number().min(30).max(99),
  }),
  international: z.object({
    _aide: Aide,
    u17Overall: z.number().min(0).max(99),
    u19Overall: z.number().min(0).max(99),
    u19OpenOverall: z.number().min(0).max(99),
    seniorScore: z.number().min(0).max(150),
    fr: z.object({
      u16Overall: z.number().min(0).max(99),
      u17Overall: z.number().min(0).max(99),
      u18Overall: z.number().min(0).max(99),
      u19Overall: z.number().min(0).max(99),
      u20Overall: z.number().min(0).max(99),
      seniorScore: z.number().min(0).max(150),
      cappedBonus: z.number().min(0).max(20),
    }),
  }),
  shop: z.object({
    _aide: Aide,
    prices: z.record(z.string(), z.number().int().min(0)),
    perks: z.object({
      reputation: z.number().min(0).max(50),
      cash: z.number().min(0),
      allAttributes: z.number().min(0).max(10),
      potential: z.number().min(0).max(15),
      injuryProneness: z.number().min(0).max(0.5),
      mentalAttribute: z.number().min(0).max(20),
    }),
  }),
  /** Cibles d'équilibre, lues seulement par l'outil de simulation (pnpm balance). */
  targets: z
    .record(
      z.string(),
      z.union([
        z.string(),
        z.object({ libelle: z.string(), hasard: z.number(), bonJoueur: z.number() }),
      ]),
    )
    .optional(),
});
export type Balance = z.infer<typeof BalanceSchema>;
