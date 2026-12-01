export { Rng, type RngState } from './core/rng';
export {
  GameStateSchema,
  CareerPhaseSchema,
  SCHEMA_VERSION,
  type GameState,
  type CareerPhase,
  type Change,
  type Outcome,
} from './core/state';
export {
  prepareTurn,
  getTurnView,
  choose,
  acknowledgeOutcome,
  oddsOf,
  type TurnView,
  type OptionView,
  type Odds,
} from './core/turn';
export {
  ContentPackSchema,
  EventSchema,
  STATUS_IDS,
  RELATION_IDS,
  SCHOOL_YEARS,
  type ContentPack,
  type GameEvent,
  type EventOption,
  type CalendarStep,
  type SeasonStep,
  type StatusId,
  type RelationId,
  type CastRole,
} from './events/schema';
export { successChance } from './events/check';
export { FIRST_SEASON, MAX_CAREER_AGE, seasonStartYear, nextSeason } from './core/season';
export { ageOn, exactAgeOn, seasonStartDate } from './core/date';
export { newGame, randomSeed, type NewGameOptions } from './core/game';
export {
  firstPhase,
  homeCurrency,
  phaseCurrency,
  hostNation,
  convert,
  type Currency,
} from './core/nation';
export {
  YouthTrackSchema,
  EuroLevelSchema,
  EuroContractSchema,
  EuropeStateSchema,
  amateurClubId,
  amateurClubVariant,
  isAmateurClub,
  euroLeague,
  worldOf,
  type YouthTrack,
  type EuroLevel,
  type EuroContract,
  type EuropeState,
} from './career/europe/europe';
export {
  CUPS,
  FRENCH_LEAGUES,
  WorldStateSchema,
  initWorld,
  advanceWorld,
  leagueOf,
  clubRating,
  simulateStandings,
  type Cup,
  type WorldState,
} from './career/europe/leagues';
export {
  academyRequirement,
  type AcademyOffer,
  type YouthClubChoice,
} from './career/europe/formation';
export { clubCoach, type Coach } from './career/europe/staff';
export { ncaaEligible, ncaaInterest, type CollegeInterest } from './career/europe/ncaaInterest';
export {
  EURO_AWARDS,
  CUP_ROUNDS,
  type CupResult,
  type EuroAward,
} from './career/europe/europeSeason';
export {
  euroOffers,
  euroYearsLeft,
  proRequirement,
  type EuroOffer,
} from './career/europe/contracts';

export {
  ATTRIBUTE_GROUPS,
  ATTRIBUTE_IDS,
  type Attributes,
  type AttributeGroup,
  type AttributeId,
} from './player/attributes';
export { POSITIONS, type Position } from './player/positions';
export { bodyAt, type Body, type Genetics } from './player/growth';
export { overallRating } from './player/overall';
export { playerValue } from './player/value';
export {
  createPlayer,
  originPreview,
  summaryValues,
  ORIGINS,
  SUMMARY_IDS,
  STARTING_AGE,
  type SummaryId,
} from './player/create';
export {
  PlayerSetupSchema,
  PlayerSchema,
  FamilyBackgroundSchema,
  OriginSchema,
  AdolescenceSchema,
  EntourageSchema,
  DreamSchema,
  type PlayerSetup,
  type Player,
  type FamilyBackground,
  type Origin,
  type Adolescence,
  type Entourage,
  type Dream,
} from './player/player';
export {
  rollIdentity,
  drawBirthPlace,
  drawName,
  isValidBirthPlace,
  type BirthPlace,
  type GeneratedIdentity,
} from './player/identity';

export { type SaveStorage, MemoryStorage } from './save/storage';
export { serialize, deserialize, IRONMAN_SLOT } from './save/serialize';
export { SaveError } from './save/errors';

export {
  PLAYOFF_ROUNDS,
  EMPTY_LINE,
  addLines,
  type Role,
  type TeamLevel,
  type StatLine,
  type GameRecord,
  type SeasonState,
  type SeasonRecord,
} from './season/types';
export { MINUTES_BY_ROLE, computeRole } from './season/role';
export { simulateLine, simulateGame } from './season/simulate';
export { record as seasonRecord, totals as sumLines, playerOverall } from './season/season';
export { develop } from './player/progression';
export { currentStep, phaseCalendar } from './events/context';
export { turnDate } from './core/calendar';
export {
  QUALIFIER_GPA,
  REDSHIRT_GPA,
  NO_PASS_NO_PLAY_GPA,
  coreGpa,
  frenchGrade,
  usesFrenchGrades,
  type Academics,
  type Focus,
  type Eligibility,
} from './player/academics';
export { TIERS, starsFor, commitChoices, type Tier, type Recruiting } from './player/recruiting';
export { requiredOverall, type School, type SchoolChoice } from './player/school';
export {
  SERVICE_IDS,
  SERVICE_COST,
  JOB_INCOME,
  TUITION_CAPACITY,
  tuitionShare,
  currencyOf,
  initialFinances,
  type Finances,
  type LedgerEntry,
  type ServiceId,
  type Job,
} from './player/finances';
export {
  INITIAL_NCAA,
  tierForStars,
  type CollegeState,
  type CollegeTier,
  type NcaaState,
  type TransferChoice,
} from './career/us/college';
export { draftScore, draftProjection, type DraftProjection } from './career/pro/draft';
export { nilIncome, revenueShare } from './player/finances';
export { NCAA_ROUNDS } from './season/types';
export {
  INITIAL_PRO,
  SALARY,
  rookieScale,
  type Contract,
  type ContractKind,
  type DraftResult,
  type ProState,
} from './career/pro/pro';
export { boardRank } from './career/pro/draft';
export { gameMinutes } from './season/season';
export {
  AWARDS,
  NBA_TEAM_MEAN,
  careerAwards,
  contractYearsLeft,
  marketValue,
  maxSalary,
  nbaSeasonsPlayed,
  salaryCap,
  teamAmbition,
  type Award,
  type FreeAgencyOffer,
} from './career/pro/nba';
export { careerEpilogue, type Epilogue } from './legacy/epilogue';
export {
  OBLIGATION_FATIGUE,
  activeContracts,
  appeal,
  sponsorIncome,
  type Obligations,
  type SponsorContract,
  type SponsorOffer,
} from './career/pro/sponsors';
export {
  careerHonours,
  groupHonours,
  type Honour,
  type HonourCategory,
  type HonourGroup,
} from './legacy/honours';
export { careerScore, type ScoreLine } from './legacy/score';
export { DREAMS, FAMILY_TARGET, dreamChoices, dreamOutcome } from './legacy/dream';
export { legacyCreation, legacyEntourage, type LegacyIdentity } from './save/migrations';
export {
  BADGES,
  BADGE_CATEGORIES,
  PLATINUM,
  availableBadges,
  earnedBadges,
  type BadgeCategory,
  type BadgeDefinition,
} from './legacy/badges';
export {
  PROFILE_SLOT,
  ProfileSchema,
  careerId,
  careerYears,
  emptyProfile,
  isCareerOver,
  profileStats,
  recordCareer,
  rememberEvents,
  type BadgeUnlock,
  type CareerEntry,
  type DailyResult,
  type Profile,
} from './legacy/profile';
export { type Objective } from './season/objectives';
export {
  CHALLENGE_TIERS,
  challengeStars,
  challengeValue,
  dailyChallenge,
  type DailyChallenge,
} from './modes/daily';
export { CHALLENGE_KINDS, type Challenge, type ChallengeKind } from './modes/challenge';
export { describeScene, type SceneActor, type SceneDescriptor } from './events/scene';
export {
  TOURNAMENTS,
  isYouthTournament,
  tournamentLine,
  type Medal,
  type TournamentId,
  type TournamentRecord,
} from './career/international';

/** Réglages d'équilibre (packages/data/balance/balance.json). */
export { balance, type Balance } from '@hd/data';
export {
  QUESTS,
  QUEST_REWARDS,
  REROLL_COST,
  STREAK_REWARDS,
  WEEKLY,
  WEEKLY_REWARD,
  dailyQuests,
  weekKey,
  weeklyChallenges,
  type QuestDefinition,
  type QuestTier,
} from './modes/quests';
export {
  JERSEYS,
  MAX_EQUIPPED_PERKS,
  MAX_STREAK_JOKERS,
  PERKS,
  priceOf,
  type JerseyId,
  type PerkId,
  type ShopItemId,
} from './modes/shop';
export {
  buyItem,
  evaluateQuests,
  rerollQuest,
  togglePerk,
  touchStreak,
  wearJersey,
} from './legacy/profile';
export {
  TeamChangeSchema,
  detectTeamChange,
  expectedRole,
  teamOf,
  type TeamChange,
} from './career/teamChange';
export { DuelSchema, duelOutcome, duelSetup, type Duel } from './modes/duel';
export {
  CHARACTER_TAGS,
  CharacterTagSchema,
  PersonalitySchema,
  TEMPERAMENT_MIN_CHOICES,
  characterOf,
  disciplineMultiplier,
  temperamentOf,
  type CharacterTag,
  type Personality,
} from './player/personality';
export {
  NEGATIVE_TRAITS,
  TRAIT_IDS,
  TRAIT_SCORE,
  TraitIdSchema,
  hasTrait,
  type EarnedTrait,
  type TraitId,
} from './player/traits';
export {
  PLAY_STYLES,
  PLAY_STYLE_AGE,
  PlayStyleSchema,
  STYLE_ATTRIBUTES,
  playStyleChoices,
  type PlayStyle,
} from './player/playStyle';
export { MOMENT_KINDS, MomentKindSchema, type MomentBoard, type MomentKind } from './season/moment';
export {
  careerRank,
  deleteCareer,
  pinCareer,
  type CareerSheet,
  type SheetSeason,
} from './legacy/profile';
