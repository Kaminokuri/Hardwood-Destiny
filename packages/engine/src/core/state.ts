import { z } from 'zod';
import { MomentBoardSchema } from '../season/moment';
import { CharacterTagSchema, PersonalitySchema } from '../player/personality';
import { TraitIdSchema } from '../player/traits';
import { PlayStyleChoiceSchema, PlayStyleSchema } from '../player/playStyle';
import { RelationIdSchema, StatusIdSchema } from '../events/schema';
import { PlayerSchema } from '../player/player';
import { GameRecordSchema, SeasonRecordSchema, SeasonStateSchema } from '../season/types';
import { AcademicsSchema } from '../player/academics';
import { FinancesSchema, LedgerEntrySchema, ServiceIdSchema } from '../player/finances';
import { CommitChoiceSchema, RecruitingSchema, TierSchema } from '../player/recruiting';
import { SchoolChoiceSchema, SchoolSchema } from '../player/school';
import { CollegeStateSchema, NcaaStateSchema } from '../career/us/college';
import { ContractSchema, DraftResultSchema, ProStateSchema } from '../career/pro/pro';
import { FreeAgencyOfferSchema } from '../career/pro/nba';
import { ChallengeSchema } from '../modes/challenge';
import { DuelSchema } from '../modes/duel';
import { InternationalStateSchema, TournamentRecordSchema } from '../career/international';
import {
  SponsorContractSchema,
  SponsorOfferSchema,
  SponsorsStateSchema,
} from '../career/pro/sponsors';
import { EuropeStateSchema } from '../career/europe/europe';
import { WorldStateSchema } from '../career/europe/leagues';
import { AcademyOfferSchema, YouthClubChoiceSchema } from '../career/europe/formation';
import { EuroOfferSchema } from '../career/europe/contracts';
import { TeamChangeSchema } from '../career/teamChange';

/** Version du format de l'état. À incrémenter (avec une migration) à chaque changement incompatible. */
export const SCHEMA_VERSION = 13;

/** Phases de carrière. « draft » et « pro_pending » : en attente du contenu pro (0.9). */
export const CareerPhaseSchema = z.enum([
  'high_school',
  'ncaa',
  'draft',
  'pro_pending',
  'g_league',
  'nba',
  /** Fin de carrière américaine à l'étranger (sauvegardes d'avant la 2.0 : carrière terminée). */
  'overseas',
  'retired',
  /** Filière française des jeunes (14-17 ans) : club, Pôle Espoirs, centre de formation, INSEP. */
  'fr_youth',
  /** Carrière en Europe : Espoirs, championnats français, clubs étrangers, coupes d'Europe. */
  'euro_pro',
]);
export type CareerPhase = z.infer<typeof CareerPhaseSchema>;

const Uint32 = z.number().int().min(0).max(0xffffffff);
const Gauge = z.number().min(0).max(100);

/** Variation affichée après un choix (« TIR À 3 POINTS +2 »). */
export const ChangeSchema = z.object({
  kind: z.enum(['attribute', 'status', 'relation']),
  id: z.string(),
  delta: z.number().int(),
});
export type Change = z.infer<typeof ChangeSchema>;

export const OutcomeSchema = z.object({
  /** Moment décisif joué pendant le tour (2.8) : tableau d'affichage de départ. */
  moment: MomentBoardSchema.optional(),
  /** Identité de jeu choisie pendant le tour (2.7). */
  playStyle: PlayStyleSchema.optional(),
  /** Traits gagnés pendant le tour (2.7). */
  traits: z.array(TraitIdSchema).optional(),
  /** Caractère du choix fait (2.7). */
  character: CharacterTagSchema.optional(),
  /** Discipline avant et après le choix (2.7). */
  discipline: z.object({ before: z.number(), after: z.number() }).optional(),
  turn: z.number().int().min(1),
  eventId: z.string(),
  optionId: z.string(),
  /** null : option sans test de réussite. */
  success: z.boolean().nullable(),
  changes: z.array(ChangeSchema),
  /** Matchs joués pendant le tour (semaine de saison régulière ou playoffs). */
  games: z.array(GameRecordSchema).optional(),
  /** Bilan affiché à la fin de la saison. */
  seasonSummary: SeasonRecordSchema.optional(),
  /** Progression des attributs pendant le tour. */
  progression: z.array(ChangeSchema).optional(),
  overall: z.object({ before: z.number(), after: z.number() }).optional(),
  /** Lycée choisi ou rejoint pendant le tour. */
  school: SchoolSchema.optional(),
  /** Université rejointe pendant le tour (transfert). */
  college: CollegeStateSchema.optional(),
  /** Résultat de la soirée de draft (absent : pas de draft ce tour ; undrafted : non drafté). */
  draft: z.union([DraftResultSchema, z.object({ undrafted: z.literal(true) })]).optional(),
  /** Contrat signé pendant le tour (10 jours…). */
  contract: ContractSchema.optional(),
  /** Distinctions obtenues pendant le tour (All-Star, récompenses de fin de saison). */
  awards: z.array(z.string()).optional(),
  /** Blessure survenue pendant le tour. */
  injury: z
    .object({ severity: z.enum(['minor', 'moderate', 'severe']), games: z.number().int() })
    .optional(),
  /** Changement d'équipe à annoncer (transfert, signature, nouvelle saison ailleurs). */
  teamChange: TeamChangeSchema.optional(),
  /** Transféré vers une autre équipe NBA pendant le tour. */
  trade: z.string().optional(),
  /** Tournoi international joué pendant le tour (Team USA). */
  tournament: TournamentRecordSchema.optional(),
  /** Sponsors : contrat signé, marque partie (clause morale), changement d'équipementier. */
  sponsor: z
    .object({
      signed: SponsorContractSchema.optional(),
      dropped: z.string().optional(),
      penalty: z.number().int().optional(),
    })
    .optional(),
  /** Europe : club rejoint pendant le tour (club amateur, centre de formation, INSEP). */
  club: z.string().optional(),
  /** France : voie choisie (club de la saison des 14 ans, proposition du carrefour des 15 ans). */
  formation: z.string().optional(),
  /** Engagement universitaire pris pendant le tour. */
  commitment: z.string().optional(),
  /** Nouvelles offres universitaires reçues pendant le tour. */
  newOffers: z.array(TierSchema).optional(),
  stars: z.object({ before: z.number(), after: z.number() }).optional(),
  /** Le joueur n'a pas pu jouer (moyenne sous 2,0). */
  ineligible: z.boolean().optional(),
  gpa: z.object({ before: z.number(), after: z.number() }).optional(),
  /** Variation d'argent du tour, ses mouvements détaillés, et services résiliés faute de moyens. */
  money: z
    .object({
      delta: z.number().int(),
      cancelled: z.array(ServiceIdSchema),
      /** Chaque gain et chaque dépense du tour, avec sa raison (absent avant la 2.0.2). */
      entries: z.array(LedgerEntrySchema).optional(),
    })
    .optional(),
});
export type Outcome = z.infer<typeof OutcomeSchema>;

export const GameStateSchema = z.object({
  meta: z.object({
    gameVersion: z.string(),
    schemaVersion: z.literal(SCHEMA_VERSION),
    createdAt: z.string(),
    mode: z.literal('ironman'),
    /** Partie lancée depuis un défi (Défi du jour) plutôt qu'une carrière libre. */
    challenge: ChallengeSchema.optional(),
    /** Partie lancée depuis le défi d'un ami (score à battre). */
    duel: DuelSchema.optional(),
  }),
  rng: z.object({
    seed: z.string(),
    state: z.tuple([Uint32, Uint32, Uint32, Uint32]),
  }),
  clock: z.object({
    /** Saison au format « 2026-27 ». */
    season: z.string().regex(/^\d{4}-\d{2}$/),
    /** Nombre de choix déjà faits. */
    turnNumber: z.number().int().min(0),
    /** Année dans la phase de carrière (0 = freshman). */
    yearIndex: z.number().int().min(0),
    /** Phase de la saison type (présaison, saison régulière…). */
    stepIndex: z.number().int().min(0),
    /** Semaines déjà jouées dans la phase en cours. */
    turnInStep: z.number().int().min(0),
    /** Choix ajoutés à la phase pour un événement incontournable (depuis la 2.6). */
    extra: z.number().int().min(0).optional(),
    /** Date du tour en cours (AAAA-MM-JJ). */
    date: z.string().optional(),
  }),
  phase: CareerPhaseSchema,
  player: PlayerSchema,
  status: z.record(StatusIdSchema, Gauge),
  relations: z.record(RelationIdSchema, z.number().min(-100).max(100)),
  flags: z.array(z.string()),
  story: z.object({
    seen: z.record(z.string(), z.object({ count: z.number().int(), lastTurn: z.number().int() })),
    queue: z.array(
      z.object({
        eventId: z.string(),
        dueTurn: z.number().int(),
        /** Événement à l'origine de la suite (2.8, « Suite : … »). */
        from: z.string().optional(),
      }),
    ),
    /** Familiarité avec chaque événement, héritée des carrières précédentes (anti-répétition). */
    familiarity: z.record(z.string(), z.number()).optional(),
  }),
  /** Saison en cours (créée au début de la saison régulière). */
  season: SeasonStateSchema.optional(),
  career: z.object({ seasons: z.array(SeasonRecordSchema) }),
  /** Dernière équipe connue (pour annoncer le changement d'équipe après la draft, par exemple). */
  lastTeamId: z.string().optional(),
  /** Lycée actuel (choisi au premier tour). */
  school: SchoolSchema.optional(),
  academics: AcademicsSchema,
  finances: FinancesSchema,
  /** Université actuelle. */
  college: CollegeStateSchema.optional(),
  ncaa: NcaaStateSchema,
  pro: ProStateSchema,
  sponsors: SponsorsStateSchema,
  /** Personnalité (2.7) : caractère des choix, tempérament, discipline. */
  personality: PersonalitySchema,
  /** Carrière européenne (filière française, clubs). */
  europe: EuropeStateSchema.optional(),
  /** Monde du basket européen : ligues, force des clubs, coupes d'Europe. */
  world: WorldStateSchema.optional(),
  /** Sélections nationales (absent dans les sauvegardes d'avant la 1.2 : aucune sélection). */
  international: InternationalStateSchema.optional(),
  recruiting: RecruitingSchema,
  /** Événement en attente de choix. Absent : à préparer ; null : plus de contenu disponible. */
  pending: z
    .object({
      eventId: z.string(),
      /** Options générées : lycées proposés. */
      schools: z.array(SchoolChoiceSchema).optional(),
      /** Options générées : engagements universitaires possibles. */
      commits: z.array(CommitChoiceSchema).optional(),
      /** Options générées : transferts universitaires (sans université = rester). */
      transfers: z
        .array(
          z.object({ id: z.enum(['a', 'b', 'c', 'd']), college: CollegeStateSchema.optional() }),
        )
        .optional(),
      /** Options générées : offres de free agency. */
      offers: z.array(FreeAgencyOfferSchema).optional(),
      /** Options générées : offres des marques. */
      sponsorOffers: z.array(SponsorOfferSchema).optional(),
      /** Options générées (France, 14 ans) : clubs de la saison. */
      youthClubs: z.array(YouthClubChoiceSchema).optional(),
      playStyles: z.array(PlayStyleChoiceSchema).optional(),
      moment: MomentBoardSchema.optional(),
      /** Suite d'un événement précédent (2.8) : son identifiant. */
      sequelOf: z.string().optional(),
      /** Options générées (France, 15 ans) : propositions du carrefour. */
      academyOffers: z.array(AcademyOfferSchema).optional(),
      /** Options générées (Europe) : propositions de contrat de l'intersaison. */
      euroOffers: z.array(EuroOfferSchema).optional(),
    })
    .nullable()
    .optional(),
  /** Résultat du dernier choix, affiché jusqu'à ce que le joueur continue. */
  lastOutcome: OutcomeSchema.optional(),
  log: z.array(
    z.object({
      turn: z.number().int(),
      eventId: z.string(),
      optionId: z.string(),
      success: z.boolean().nullable(),
    }),
  ),
});
export type GameState = z.infer<typeof GameStateSchema>;
