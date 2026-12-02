import { balance } from '@hd/data';
import {
  earnTraits,
  traitProgressFactor,
  traitRecoveryFactor,
  type TraitId,
} from '../player/traits';
import { MAX_CHANCE, MIN_CHANCE, successChance } from '../events/check';
import { matches } from '../events/conditions';
import { currentStep, phaseCalendar } from '../events/context';
import { transferChoices, type CollegeState } from '../career/us/college';
import { afterStep, endOfYear, enterGLeague } from '../career/transitions';
import {
  detectTeamChange,
  plannedRole,
  teamOf,
  tradeCounterpart,
  tradeReason,
  type TeamChange,
} from '../career/teamChange';
import { runDraft } from '../career/pro/draftNight';
import { healInjury, inflictInjury, rollInjury } from '../career/pro/injury';
import {
  declineNationalTeam,
  openNationalTeamInvite,
  playTournament,
  type TournamentRecord,
} from '../career/international';
import {
  ageNow,
  allStarSelection,
  extensionContract,
  freeAgencyOffers,
  NBA_ROSTER_OFFSET,
  nbaSeasonsPlayed,
  seasonAwards,
  teamAmbition,
  teamStrength,
  tradeDestination,
  type FreeAgencyOffer,
} from '../career/pro/nba';
import type { Contract } from '../career/pro/pro';
import {
  NEGOTIATION_CHECK,
  NEGOTIATION_RAISE,
  bestOffer,
  driftImage,
  obligationsFatigue,
  raiseMainContract,
  refreshSponsorInterest,
  scandalDrop,
  signSponsor,
  sponsorOffers,
  switchShoeBrand,
  type SponsorContract,
  type SponsorOffer,
} from '../career/pro/sponsors';
import { nextSeason } from './season';
import { record as recordLedger } from '../player/finances';
import { EXHAUSTION, applyEffects } from '../events/effects';
import type { CalendarStep, ContentPack, Effect, EventOption, GameEvent } from '../events/schema';
import { hasCriticalEvent, hasDecision, selectEvent, selectMoment } from '../events/select';
import { bodyAt } from '../player/growth';
import { FOCUS_PROGRESS, applyGpa, coreGpa, eligibilityOf, gpaDrift } from '../player/academics';
import {
  JOB_FATIGUE,
  PHYSIO_RECOVERY,
  TUTOR_GPA,
  cashFlow,
  moneyProgressMultiplier,
  record as recordMoney,
} from '../player/finances';
import { develop } from '../player/progression';
import type { Role } from '../season/types';
import { MOMENT_CHANCE, momentBoard, settleMomentScore } from '../season/moment';
import { enrichSeason, seasonStart } from '../season/world';
import { clampRating } from '../player/attributes';
import {
  STYLE_ATTRIBUTES,
  STYLE_BONUS,
  playStyleChoices,
  type PlayStyle,
} from '../player/playStyle';
import {
  characterOf,
  disciplineMultiplier,
  NATURES,
  NATURE_CHANCE,
  NATURE_MORALE,
  recordCharacter,
  recordNature,
  spiritWord,
  stanceOf,
  type CharacterTag,
  type Nature,
  type Spirit,
  type Stance,
} from '../player/personality';
import { commitChoices, prospectScore, updateRecruiting, type Tier } from '../player/recruiting';
import { schoolChoices, transferTarget, type School } from '../player/school';
import { playerValue } from '../player/value';
import { euroCoaching, euroExposure } from '../career/europe/europe';
import {
  acceptAcademyOffer,
  academyOffers,
  joinYouthClub,
  trialsChance,
  youthClubChoices,
  type AcademyOffer,
  type YouthClubChoice,
} from '../career/europe/formation';
import {
  acceptEuroOffer,
  euroOffers,
  loanOffers,
  type EuroOffer,
} from '../career/europe/contracts';
import {
  FINAL_MVP,
  cupLine,
  finalFourMvp,
  euroAllStarSelection,
  euroAwards,
  hasEuroAllStar,
  leagueRosterLevel,
  playsEuroPro,
  regularSeasonRank,
  simulateCup,
  TROPHY_NIGHT_AWARDS,
} from '../career/europe/europeSeason';
import { isAmateurClub, worldOf } from '../career/europe/europe';
import { clubOutlook } from '../career/europe/leagues';
import { MINUTES_BY_ROLE } from '../season/role';
import { objectiveEffects } from '../season/objectives';
import {
  atLargeBid,
  finishSeason,
  playCollegePostseason,
  playEuroPlayoffs,
  playNbaPlayoffs,
  playPlayoffs,
  playRegularGames,
  playerOverall,
  qualifies,
  startSeason,
  type MatchEffects,
} from '../season/season';
import { totals as sumLines, record as seasonRecordOf } from '../season/season';
import type { GameRecord, SeasonRecord } from '../season/types';
import { gamesForTurn, turnDate, weeksForChoice } from './calendar';
import { clone } from './clone';
import { exactAgeOn } from './date';
import { Rng } from './rng';
import type { Change, GameState, Outcome } from './state';
import type { ServiceId } from '../player/finances';

export interface OptionView {
  id: EventOption['id'];
  available: boolean;
  /**
   * Indication qualitative pour les options avec test de réussite (jamais de pourcentage exact) :
   * favorable (≥ 60 %), incertain (35-60 %), risqué (< 35 %).
   */
  odds?: Odds;
  /** Option générée : lycée proposé (et son verrou éventuel). */
  school?: School;
  locked?: 'level' | 'tuition';
  /** Le lycée proposé offre une bourse. */
  scholarship?: boolean;
  /** Offre surprise des recruteurs (premier choix de la carrière). */
  surprise?: boolean;
  /** Prix de l'option (USD). */
  cost?: number;
  /** Option générée : engagement universitaire (et université précise). */
  commit?: string;
  commitTeam?: string;
  /** Option générée : transfert universitaire (absent : rester). */
  transfer?: CollegeState;
  /** Option générée : offre de free agency (contrat, ou départ à l'étranger / retraite). */
  offer?: FreeAgencyOffer;
  /** Option générée : offre d'une marque, ou négociation. */
  sponsorOffer?: SponsorOffer;
  /** Option générée (France, 14 ans) : club de la saison. */
  youthClub?: YouthClubChoice;
  /** Option générée (France, 15 ans) : proposition du carrefour. */
  academyOffer?: AcademyOffer;
  /** Option générée (Europe) : proposition de contrat. */
  euroOffer?: EuroOffer;
  /** Le joueur est épuisé et l'option le fatigue encore : risque de blessure. */
  exhausted?: boolean;
  /** Offre de contrat (2.8) : rôle prévu dans l'équipe. */
  plannedRole?: Role;
  /** Option qui entraîne une suite (2.8) : « À suivre ». */
  followUp?: boolean;
  /** Option générée (2.7) : identité de jeu proposée. */
  playStyle?: PlayStyle;
  /** Caractère du choix (2.7) : Bosseur, Audacieux, Meneur, Fidèle, Star. */
  character?: CharacterTag;
  /**
   * Esprit du choix (2.12) : affiché seulement s'il sert ou dessert la nature du joueur, sur deux
   * options au plus par tour.
   */
  spirit?: { word: Spirit; stance: Stance };
  /** Option générée (2.12) : nature proposée au début de la carrière. */
  nature?: Nature;
  /** Offre de contrat (2.14) : ambition de l'équipe la saison prochaine. */
  outlook?: 'contender' | 'playoff' | 'rebuilding';
}

export type Odds = 'favorable' | 'uncertain' | 'risky';

export function oddsOf(chance: number): Odds {
  if (chance >= 0.6) return 'favorable';
  if (chance >= 0.35) return 'uncertain';
  return 'risky';
}

export type TurnView =
  | {
      kind: 'event';
      /** Numéro affiché : « CHOIX 07 ». */
      number: number;
      event: GameEvent;
      step: CalendarStep;
      options: OptionView[];
    }
  | { kind: 'end_of_content' };

/** Récupération naturelle de fatigue à chaque tour. */
const FATIGUE_RECOVERY = 8;

function findEvent(content: ContentPack, id: string): GameEvent {
  const event = content.events.find((e) => e.id === id);
  if (!event) throw new Error(`Événement inconnu : ${id}`);
  return event;
}

/** Met à jour la date du tour et la morphologie du joueur (croissance). */
function syncDate(state: GameState, content: ContentPack): void {
  const step = currentStep(state, content);
  if (!step) return;
  state.clock.date = turnDate(state.clock.season, step, state.clock.turnInStep);
  state.player.body = bodyAt(
    state.player.hidden.genetics,
    exactAgeOn(state.player.identity.birthDate, state.clock.date),
  );
}

/** Des playoffs manqués gardent plus rarement leur propre choix (2.13). */
const MISSED_PLAYOFFS_SPOTLIGHT = 0.4;

/** L'équipe du joueur dispute les playoffs (ou le tournoi NCAA) cette saison. */
function qualifiedForPlayoffs(state: GameState): boolean {
  return state.flags.includes('playoffs_qualified') || state.flags.includes('march_madness');
}

/** Tire le prochain événement et l'enregistre dans l'état (modifié en place). */
function drawNext(state: GameState, content: ContentPack, rng: Rng): void {
  refreshSponsorInterest(state);
  for (let guard = 0; guard < 6; guard++) {
    // L'été : les sélections nationales convoquent les meilleurs joueurs de l'année.
    const now = currentStep(state, content);
    if (now?.stage === 'summer' && state.clock.date) {
      openNationalTeamInvite(state, Number(state.clock.date.slice(0, 4)));
    }
    // Intersaison ou été sans vraie décision : la phase est sautée (comme le mercato, elle ne
    // s'ouvre que lorsqu'il y a quelque chose à décider).
    if (!now?.optional || state.clock.turnInStep > 0 || hasDecision(state, content)) break;
    // Une part des phases facultatives garde un choix ordinaire (2.13) : leurs événements restent
    // possibles, sans alourdir chaque saison.
    if (now.spotlight && rng.chance(now.spotlight)) break;
    // Les semaines de la phase sautée se vivent quand même : argent, repos, progression.
    for (let w = 0; w < now.turns; w++) {
      state.clock.turnInStep = w;
      syncDate(state, content);
      liveWeek(state, content, rng, now);
    }
    nextStep(state, content, rng, now.stage);
    syncDate(state, content);
    // Avant-saison sautée (2.13) : les premières semaines de la saison régulière se jouent en
    // coulisses, et le choix tombe en pleine saison (série en cours, statistiques, rôle).
    const entered = currentStep(state, content);
    if (entered?.stage === 'regular_season' && state.clock.turnInStep === 0) {
      if (!state.season) beginRegularSeason(state, rng, entered.games ?? 0, entered.yearIndex);
      const lead = Math.min(entered.lead ?? 0, entered.turns - 1);
      for (let w = 0; w < lead; w++) {
        state.clock.turnInStep = w;
        syncDate(state, content);
        const week = playSeason(state, entered, rng, matchEffectsOf([]));
        applyEffects(state, weekAftermath(state, week.games));
        liveWeek(state, content, rng, entered);
      }
      state.clock.turnInStep = lead;
      syncDate(state, content);
    }
  }
  const step = currentStep(state, content);
  const moment = step ? selectMoment(state, content, rng) : undefined;
  const event = moment ?? (step ? selectEvent(state, content, rng) : undefined);
  if (!event) {
    state.pending = null;
    return;
  }
  state.pending = { eventId: event.id };
  // Suite d'un événement précédent : annoncée comme telle (« Suite : … »).
  const sequel = state.story.queue.find(
    (q) => q.eventId === event.id && q.dueTurn <= state.clock.turnNumber && q.from,
  );
  if (sequel?.from) state.pending.sequelOf = sequel.from;
  // Moment décisif : le tableau d'affichage (score, temps restant, enjeu) est tiré maintenant.
  if (event.moment && step) {
    state.pending.moment = momentBoard(state, rng, event.moment, step.stage, event.board);
  }
  // Événements dynamiques : les options sont générées maintenant et sauvegardées (Ironman).
  if (event.dynamic === 'school_choice') {
    state.pending.schools = schoolChoices(state, rng, playerOverall(state));
  } else if (event.dynamic === 'commitment') {
    state.pending.commits = commitChoices(state);
  } else if (event.dynamic === 'transfer_portal') {
    const last = state.career.seasons[state.career.seasons.length - 1]?.totals;
    const ppg = last && last.games > 0 ? last.pts / last.games : 0;
    state.pending.transfers = transferChoices(state, rng, ppg);
  } else if (event.dynamic === 'free_agency') {
    state.pending.offers = freeAgencyOffers(state, rng, ageNow(state));
  } else if (event.dynamic === 'sponsor_offer') {
    // Signé pendant la saison : il commence tout de suite ; à l'intersaison, la saison prochaine.
    const step = currentStep(state, content);
    const later = step?.stage === 'offseason' || step?.stage === 'summer';
    const start = later ? nextSeason(state.clock.season) : state.clock.season;
    state.pending.sponsorOffers = sponsorOffers(state, rng, start);
  } else if (event.dynamic === 'play_style') {
    state.pending.playStyles = playStyleChoices(state.player.attributes);
  } else if (event.dynamic === 'youth_club_choice') {
    state.pending.youthClubs = youthClubChoices(state);
  } else if (event.dynamic === 'academy_offers') {
    state.pending.academyOffers = academyOffers(state, rng);
  } else if (event.dynamic === 'euro_offers') {
    state.pending.euroOffers = euroOffers(state, rng);
  } else if (event.dynamic === 'loan_offers') {
    state.pending.euroOffers = loanOffers(state, rng);
  }
}

/** Passe les fins d'année en attente (sauvegarde migrée, fin de phase). */
function settleClock(state: GameState, content: ContentPack, rng: Rng): void {
  // Ancienne voie pro (0.8) : elle passe désormais par la G League.
  if (state.phase === 'pro_pending') enterGLeague(state, rng, 'g_league');
  // Calendrier raccourci depuis la sauvegarde : un tour au-delà de son étape passe à la suivante.
  const step = phaseCalendar(state, content)?.season[state.clock.stepIndex];
  if (step && state.clock.turnInStep >= step.turns) {
    state.clock.stepIndex += 1;
    state.clock.turnInStep = 0;
  }
  for (let guard = 0; guard < 4; guard++) {
    const calendar = phaseCalendar(state, content);
    if (!calendar || state.clock.stepIndex < calendar.season.length) return;
    endOfYear(state, rng);
  }
}

/**
 * Prépare le tour à jouer s'il ne l'est pas encore (nouvelle partie, sauvegarde migrée).
 * Le tour préparé est sauvegardé : recharger la page ne change pas l'événement proposé.
 */
export function prepareTurn(state: GameState, content: ContentPack): GameState {
  if (state.pending !== undefined && state.clock.date !== undefined) return state;
  const next = clone(state);
  const rng = Rng.restore(next.rng.state);
  settleClock(next, content, rng);
  syncDate(next, content);
  if (next.pending === undefined) drawNext(next, content, rng);
  next.rng.state = rng.snapshot();
  return next;
}

export function getTurnView(state: GameState, content: ContentPack): TurnView {
  const step = currentStep(state, content);
  if (!state.pending || !step) return { kind: 'end_of_content' };
  const event = findEvent(content, state.pending.eventId);
  return {
    kind: 'event',
    number: state.clock.turnNumber + 1,
    event,
    step,
    options: withSpirit(
      state,
      event,
      event.options.flatMap((o): OptionView[] => {
        if (event.dynamic === 'school_choice') {
          const choice = state.pending?.schools?.find((c) => c.id === o.id);
          if (!choice) return [];
          return [
            {
              id: o.id,
              available: !choice.locked,
              school: choice.school,
              ...(choice.locked ? { locked: choice.locked } : {}),
              ...(choice.scholarship ? { scholarship: true } : {}),
              ...(choice.surprise ? { surprise: true } : {}),
            },
          ];
        }
        if (event.dynamic === 'commitment') {
          const choice = state.pending?.commits?.find((c) => c.id === o.id);
          return choice
            ? [
                {
                  id: o.id,
                  available: true,
                  commit: choice.target,
                  ...(choice.teamId ? { commitTeam: choice.teamId } : {}),
                },
              ]
            : [];
        }
        if (event.dynamic === 'sponsor_offer') {
          const offer = state.pending?.sponsorOffers?.find((c) => c.id === o.id);
          if (!offer) return [];
          return [
            {
              id: o.id,
              available: true,
              sponsorOffer: offer,
              ...(offer.negotiate ? { odds: oddsOf(successChance(state, NEGOTIATION_CHECK)) } : {}),
            },
          ];
        }
        if (event.dynamic === 'free_agency') {
          const offer = state.pending?.offers?.find((c) => c.id === o.id);
          if (!offer) return [];
          const role = offer.contract
            ? plannedRole(state, { nbaStrength: offer.teamStrength })
            : undefined;
          return [
            {
              id: o.id,
              available: true,
              offer,
              ...(role ? { plannedRole: role } : {}),
              ...(offer.contract ? { outlook: teamAmbition(offer.teamStrength) } : {}),
            },
          ];
        }
        if (event.dynamic === 'nature') {
          const index = event.options.indexOf(o);
          const nature = NATURES[index];
          return nature ? [{ id: o.id, available: true, nature }] : [];
        }
        if (event.dynamic === 'play_style') {
          const choice = state.pending?.playStyles?.find((c) => c.id === o.id);
          return choice ? [{ id: o.id, available: true, playStyle: choice.style }] : [];
        }
        if (event.dynamic === 'youth_club_choice') {
          const choice = state.pending?.youthClubs?.find((c) => c.id === o.id);
          return choice ? [{ id: o.id, available: !choice.locked, youthClub: choice }] : [];
        }
        if (event.dynamic === 'euro_offers' || event.dynamic === 'loan_offers') {
          const offer = state.pending?.euroOffers?.find((c) => c.id === o.id);
          if (!offer) return [];
          // Club pro : rôle prévu dans son effectif (une offre NBA n'a pas d'effectif connu ici),
          // y compris pour une prolongation (2.14).
          const role =
            offer.kind === 'pro' ||
            offer.kind === 'loan' ||
            (offer.kind === 'stay' && offer.contract && offer.level !== 'espoirs')
              ? plannedRole(state, { clubId: offer.clubId })
              : undefined;
          // Club pro : son ambition face à sa ligue (2.14).
          const club = offer.clubId;
          const outlook =
            club && offer.contract && !isAmateurClub(club)
              ? clubOutlook(worldOf(state), club)
              : undefined;
          return [
            {
              id: o.id,
              available: true,
              euroOffer: offer,
              ...(role ? { plannedRole: role } : {}),
              ...(outlook ? { outlook } : {}),
            },
          ];
        }
        if (event.dynamic === 'academy_offers') {
          const offer = state.pending?.academyOffers?.find((c) => c.id === o.id);
          if (!offer) return [];
          return [
            {
              id: o.id,
              available: true,
              academyOffer: offer,
              ...(offer.kind === 'trials' ? { odds: oddsOf(trialsChance(state)) } : {}),
            },
          ];
        }
        if (event.dynamic === 'transfer_portal') {
          const choice = state.pending?.transfers?.find((c) => c.id === o.id);
          return choice
            ? [
                {
                  id: o.id,
                  available: true,
                  ...(choice.college ? { transfer: choice.college } : {}),
                },
              ]
            : [];
        }
        return [
          {
            id: o.id,
            available:
              (!o.requires || matches(o.requires, state, step)) &&
              state.finances.cash >= optionCost(o),
            odds: o.check ? oddsOf(successChance(state, o.check, event.scene)) : undefined,
            ...(optionCost(o) > 0 ? { cost: optionCost(o) } : {}),
            // Un moment décisif n'affiche pas de caractère : tout s'y joue sur l'action.
            ...(characterOf(o) && !event.moment ? { character: characterOf(o) } : {}),
            // Suite signalée (2.8) : l'option programme un événement de suite.
            ...([...o.effects, ...o.onSuccess, ...o.onFailure].some((e) => 'followUp' in e)
              ? { followUp: true }
              : {}),
            ...(state.status.fatigue >= EXHAUSTION && addsFatigue(o.effects)
              ? { exhausted: true }
              : {}),
          },
        ];
      }),
    ),
  };
}

/**
 * Esprits d'un tour (2.12) : chaque option dont le caractère touche la nature du joueur reçoit un
 * mot d'esprit, affiché seulement si le tour oppose une option servie à une option desservie.
 */
export function withSpirit(state: GameState, event: GameEvent, views: OptionView[]): OptionView[] {
  const nature = state.personality.nature;
  if (!nature || event.dynamic) return views;
  if (views.filter((v) => v.available).length < 2) return views;
  const candidates = views.flatMap((v) => {
    const option = event.options.find((o) => o.id === v.id);
    const family = option && v.available ? characterOf(option) : undefined;
    const stance = family ? stanceOf(nature, family) : undefined;
    return option && family && stance
      ? [{ id: v.id, spirit: { word: spiritWord(option, family), stance } }]
      : [];
  });
  // Seulement quand le tour déchire la nature : une option servie face à une option desservie.
  // Ailleurs, aucune étiquette, pour qu'elles gardent leur impact.
  const served = candidates.find((c) => c.spirit.stance === 'with');
  const opposed = candidates.find((c) => c.spirit.stance === 'against');
  if (!served || !opposed) return views;
  const kept = [served, opposed];
  return views.map((v) => {
    const k = kept.find((c) => c.id === v.id);
    return k ? { ...v, spirit: k.spirit } : v;
  });
}

/**
 * Prix d'une option : son coût, plus les dépenses certaines de ses effets (« Acheter une maison à
 * tes parents »). Il est affiché, exigé pour choisir l'option, et débité une seule fois.
 */
export function optionCost(option: EventOption): number {
  const spent = option.effects.reduce(
    (sum, e) => sum + ('money' in e && e.money < 0 ? -e.money : 0),
    0,
  );
  return (option.cost ?? 0) + spent;
}

/** Fatigue ajoutée par des effets (un entraînement intense, une nuit blanche…). */
function addsFatigue(effects: readonly Effect[]): boolean {
  return effects.some((e) => 'status' in e && e.status === 'fatigue' && e.delta >= 6);
}

function matchEffectsOf(effects: readonly Effect[]): MatchEffects {
  const result: MatchEffects = { stats: {} };
  for (const effect of effects) {
    if ('gameResult' in effect) result.result = effect.gameResult;
    if ('gameStat' in effect)
      result.stats[effect.gameStat] = (result.stats[effect.gameStat] ?? 0) + effect.delta;
  }
  return result;
}

/** Conséquences d'une semaine de matchs sur le moral, la réputation et la fatigue. */
function weekAftermath(state: GameState, games: readonly GameRecord[]): Effect[] {
  if (games.length === 0) return [];
  const wins = games.filter((g) => g.win).length;
  const morale = Math.max(-8, Math.min(8, 2 * wins - 2 * (games.length - wins)));
  const ppg = games.reduce((s, g) => s + g.line.pts, 0) / games.length;
  const levelFactor = state.season?.level === 'varsity' ? 1 : 0.5;
  // Bien jouer fait grandir la réputation ; un rôle modeste ne la fait pas baisser.
  // Un lycée exposé amplifie la réputation acquise sur le terrain.
  // Exposition médiatique : celle du programme au lycée et à l'université, celle de la ligue chez les pros.
  const program = state.phase === 'ncaa' ? state.college : state.school;
  const exposureLevel =
    state.phase === 'nba'
      ? 80
      : state.phase === 'g_league'
        ? 45
        : state.phase === 'fr_youth' || state.phase === 'euro_pro'
          ? euroExposure(state)
          : (program?.profile.exposure ?? 45);
  const exposure = 0.6 + exposureLevel / 125;
  const reputation = Math.round(Math.max(0, Math.min(5, (ppg - 8) / 4)) * levelFactor * exposure);
  const minutes = games.reduce((s, g) => s + g.line.min, 0);
  return [
    { status: 'morale', delta: morale },
    { status: 'reputation', delta: reputation },
    { status: 'fatigue', delta: Math.round(minutes / 25) },
  ];
}

interface SeasonTurn {
  games: GameRecord[];
  summary?: SeasonRecord;
  awards?: string[];
  injury?: Outcome['injury'];
  injuryChanges?: Outcome['changes'];
}

/** NBA : All-Star à mi-saison, blessures pendant la saison régulière. */
function nbaWeek(state: GameState, rng: Rng, turn: SeasonTurn): void {
  const injury = rollInjury(state, rng, ageNow(state));
  if (injury) {
    turn.injury = { severity: injury.severity, games: injury.games };
    turn.injuryChanges = injury.changes;
  }
}

/**
 * Début de saison régulière (depuis la 2.6, un seul choix couvre toute la saison) : la sélection
 * pour le match des étoiles se décide d'après la saison précédente, pour que l'événement du
 * week-end All-Star puisse se présenter pendant la saison.
 */
function preselectAllStar(state: GameState, rng: Rng): void {
  const season = state.season;
  if (!season) return;
  const previous = [...state.career.seasons].reverse().find((s) => s.phase === state.phase);
  if (!previous) return;
  if (state.phase === 'nba' && allStarSelection(state, previous.totals, rng)) {
    season.awards = [...(season.awards ?? []), 'all_star'];
    state.flags.push('all_star');
  } else if (
    playsEuroPro(state) &&
    hasEuroAllStar(season.league) &&
    euroAllStarSelection(state, previous.totals, leagueRosterLevel(state, season.league ?? ''), rng)
  ) {
    season.awards = [...(season.awards ?? []), 'euro_all_star'];
    state.flags.push('euro_all_star');
    if (!state.flags.includes('award_euro_all_star')) state.flags.push('award_euro_all_star');
  }
}

/** Entre en saison régulière : effectif, rôle, objectif, puis présélection All-Star. */
/** Fin de saison : bilan enrichi (2.8), valeur marchande, puis entrée dans l'historique. */
function archiveSeason(state: GameState, summary: SeasonRecord): void {
  enrichSeason(state, summary);
  state.career.seasons.push({ ...summary, value: playerValue(state) });
}

function beginRegularSeason(state: GameState, rng: Rng, games: number, yearIndex: number): void {
  state.season = startSeason(state, rng, games, yearIndex);
  state.season.start = seasonStart(state);
  // Une saison sur trois environ n'a pas de moment décisif.
  if (rng.chance(MOMENT_CHANCE)) state.season.moment = 'due';
  preselectAllStar(state, rng);
}

/** Playoffs NBA : deux tours par semaine ; bilan et récompenses à la fin des Finales. */
function nbaPostseason(
  state: GameState,
  step: CalendarStep,
  rng: Rng,
  effects: MatchEffects,
): SeasonTurn {
  const first = state.clock.turnInStep === 0;
  const games = first
    ? playNbaPlayoffs(state, rng, effects, 1, 2)
    : playNbaPlayoffs(state, rng, effects, 3, 4);
  const out = !state.season?.playoffs?.qualified || state.flags.includes('playoffs_out');
  if (first && !out) state.flags.push('playoffs_deep');
  if (out && !state.flags.includes('playoffs_over')) state.flags.push('playoffs_over');
  if (state.clock.turnInStep < step.turns - 1) return { games };
  const rookie = nbaSeasonsPlayed(state) === 0;
  const summary = finishSeason(state, step.schoolYear);
  const awards = seasonAwards(state, summary, rng, rookie);
  if (awards.length > 0) summary.awards = [...(summary.awards ?? []), ...awards];
  if (awards.includes('champion') && !state.flags.includes('champion_ring')) {
    state.flags.push('champion_ring');
  }
  for (const award of awards) {
    if (!state.flags.includes(`award_${award}`)) state.flags.push(`award_${award}`);
  }
  archiveSeason(state, summary);
  return { games, summary, ...(awards.length > 0 ? { awards } : {}) };
}

/**
 * Playoffs d'une ligue pro européenne : quarts et demies, puis la finale ; bilan, coupe d'Europe et
 * distinctions à la fin.
 */
function euroPostseason(
  state: GameState,
  step: CalendarStep,
  rng: Rng,
  effects: MatchEffects,
): SeasonTurn {
  const first = state.clock.turnInStep === 0;
  const games = first
    ? playEuroPlayoffs(state, rng, effects, 1, 2)
    : playEuroPlayoffs(state, rng, effects, 3, 3);
  const out = !state.season?.playoffs?.qualified || state.flags.includes('playoffs_out');
  if (first && !out) state.flags.push('playoffs_deep');
  if (out && !state.flags.includes('playoffs_over')) state.flags.push('playoffs_over');
  if (state.clock.turnInStep < step.turns - 1) return { games };
  const season = state.season!;
  const summary = finishSeason(state, step.schoolYear);
  const awards: string[] = [];
  if (summary.playoffs.champion && !state.flags.includes('euro_champion')) {
    state.flags.push('euro_champion');
  }
  // Coupe d'Europe : le parcours dépend de la force de l'équipe, portée par le joueur.
  const cup = worldOf(state).cups[state.europe!.clubId];
  if (cup) {
    const share = MINUTES_BY_ROLE[season.role] / 32;
    const strength = season.teamRating + (playerOverall(state) - season.rosterRating) * share * 0.5;
    const result = simulateCup(cup, strength, rng);
    const line = cupLine(result, summary.totals, rng);
    summary.cup = { ...result, line };
    if (result.round === 'champion') {
      awards.push(`${cup}_champion`);
      if (finalFourMvp(season.role, line, rng)) awards.push(FINAL_MVP[cup]);
    }
  }
  const league = season.league ?? '';
  const individual = euroAwards(state, summary, leagueRosterLevel(state, league), rng);
  awards.push(...individual);
  // Les lauréats sont attendus à la soirée des trophées de la ligue.
  if (individual.some((a) => TROPHY_NIGHT_AWARDS.includes(a))) state.flags.push('euro_trophies');
  if (awards.length > 0) summary.awards = [...(summary.awards ?? []), ...awards];
  for (const award of awards) {
    if (!state.flags.includes(`award_${award}`)) state.flags.push(`award_${award}`);
  }
  archiveSeason(state, summary);
  return { games, summary, ...(awards.length > 0 ? { awards } : {}) };
}

/** Matchs du tour selon la phase de la saison. */
function playSeason(
  state: GameState,
  step: CalendarStep,
  rng: Rng,
  effects: MatchEffects,
): SeasonTurn {
  if (step.stage === 'postseason' && state.phase === 'nba' && state.season) {
    return nbaPostseason(state, step, rng, effects);
  }
  if (step.stage === 'postseason' && playsEuroPro(state) && state.season) {
    return euroPostseason(state, step, rng, effects);
  }
  if (step.stage === 'regular_season') {
    if (!state.season) beginRegularSeason(state, rng, step.games ?? 0, step.yearIndex);
    const season = state.season!;
    const games = playRegularGames(state, rng, gamesForTurn(step, state.clock.turnInStep), effects);
    const turn: SeasonTurn = { games };
    if (state.phase === 'nba') nbaWeek(state, rng, turn);
    if (state.clock.turnInStep === step.turns - 1) {
      const end = ['playoffs_qualified', 'playoffs_missed', 'march_madness', 'no_tournament'];
      state.flags = state.flags.filter((f) => !end.includes(f));
      if (state.phase === 'ncaa')
        state.flags.push(atLargeBid(state) ? 'march_madness' : 'no_tournament');
      else if (playsEuroPro(state)) {
        // Europe : les huit premiers du classement disputent les playoffs.
        const { wins, losses } = seasonRecordOf(season);
        const rank = regularSeasonRank(
          state,
          season.league ?? '',
          wins / Math.max(1, wins + losses),
          rng,
        );
        season.rank = rank;
        state.flags.push(rank <= 8 ? 'playoffs_qualified' : 'playoffs_missed');
      } else state.flags.push(qualifies(season) ? 'playoffs_qualified' : 'playoffs_missed');
    }
    return turn;
  }
  if (step.stage === 'postseason' && state.season && !state.season.playoffs) {
    const games =
      state.phase === 'ncaa'
        ? playCollegePostseason(state, rng, effects)
        : playPlayoffs(state, rng, effects);
    const summary = finishSeason(state, step.schoolYear);
    archiveSeason(state, summary);
    if (state.phase === 'g_league') markProInterest(state, summary);
    // Moyenne de l'année ; à la fin du lycée, vérification de l'éligibilité NCAA.
    state.academics.yearGpas.push(state.academics.gpa);
    if (
      state.phase === 'high_school' &&
      (step.schoolYear === 'senior' || step.schoolYear === 'postgrad')
    ) {
      state.academics.eligibility = eligibilityOf(coreGpa(state.academics));
      state.flags.push(`ncaa_${state.academics.eligibility}`);
    }
    return { games, summary };
  }
  return { games: [] };
}

/**
 * Fin de saison de G League : les équipes NBA s'intéressent aux joueurs qui ont dominé ;
 * un joueur jamais drafté peut tenter la draft dès 19 ans.
 */
function markProInterest(state: GameState, summary: SeasonRecord): void {
  const ppg = summary.totals.games > 0 ? summary.totals.pts / summary.totals.games : 0;
  // Une équipe NBA ne propose un contrat qu'à un joueur qui a le niveau minimum : une offre
  // affichée est toujours honorée.
  // L'offre tient compte des progrès de l'intersaison et de l'été (environ deux points).
  const ready = playerOverall(state) >= balance.gLeague.nbaContractMinOverall - 2;
  // Un appel de 10 jours éveille l'intérêt d'une équipe, mais sans le niveau, pas d'offre de contrat.
  if (!ready) state.flags = state.flags.filter((f) => f !== 'nba_interest');
  if (
    ready &&
    (playerOverall(state) >= balance.gLeague.nbaInterestOverall ||
      ppg >= balance.gLeague.nbaInterestPpg ||
      state.pro.callUps > 0)
  )
    state.flags.push('nba_interest');
  const age = exactAgeOn(
    state.player.identity.birthDate,
    state.clock.date ?? `${state.clock.season.slice(0, 4)}-04-01`,
  );
  // Un seul passage par la draft : un non-drafté devient ensuite agent libre.
  if (!state.pro.draft && !state.pro.undrafted && age >= 19) state.flags.push('draft_eligible_gl');
}

/** Ce qu'une semaine change en dehors des matchs. */
interface WeekLife {
  flow: { delta: number; cancelled: ServiceId[] };
  dropped?: string;
  gpaBefore: number;
  progression: Change[];
  newOffers: Tier[];
  starsBefore: number;
}

/**
 * Une semaine de vie en dehors des matchs : argent (poche, petit boulot, salaire, sponsors),
 * fatigue et récupération, moyenne scolaire, progression, recrutement. Jouée pour chaque semaine
 * d'un choix, et pour les semaines d'une intersaison sautée.
 */
function liveWeek(state: GameState, content: ContentPack, rng: Rng, step: CalendarStep): WeekLife {
  const yearTurns =
    phaseCalendar(state, content)?.season.reduce((sum, s) => sum + s.turns, 0) ?? undefined;
  const flow = cashFlow(state, state.clock.turnNumber + 1, yearTurns);
  let dropped: string | undefined;
  if (state.finances.job)
    state.status.fatigue = Math.min(100, state.status.fatigue + JOB_FATIGUE[state.finances.job]);
  if (state.phase === 'nba' || playsEuroPro(state)) {
    // Obligations des sponsors, image qui revient à la normale, clause morale après un scandale.
    state.status.fatigue = Math.min(100, state.status.fatigue + obligationsFatigue(state));
    dropped = scandalDrop(state, rng);
    driftImage(state);
  }
  const recovery = Math.round(
    (FATIGUE_RECOVERY + (state.finances.services.includes('physio') ? PHYSIO_RECOVERY : 0)) *
      traitRecoveryFactor(state),
  );
  state.status.fatigue = Math.max(0, state.status.fatigue - recovery);

  // Scolarité : la moyenne évolue pendant l'année scolaire (pas l'été).
  const gpaBefore = state.academics.gpa;
  const studying =
    state.phase === 'high_school' || state.phase === 'ncaa' || state.phase === 'fr_youth';
  if (step.stage !== 'summer' && studying) {
    const tutor = state.finances.services.includes('tutor') ? TUTOR_GPA : 0;
    applyGpa(state.academics, gpaDrift(state, rng) + tutor);
  }

  const age = Math.floor(
    exactAgeOn(state.player.identity.birthDate, state.clock.date ?? '2026-09-01'),
  );
  const minutesShare = state.season ? MINUTES_BY_ROLE[state.season.role] / 32 : 0.3; // part du temps de jeu
  const program = state.phase === 'ncaa' ? state.college : state.school;
  // Chez les pros, l'encadrement est celui d'une équipe professionnelle.
  const coachingLevel =
    state.phase === 'nba'
      ? 75
      : state.phase === 'g_league'
        ? 62
        : state.phase === 'fr_youth' || state.phase === 'euro_pro'
          ? euroCoaching(state)
          : (program?.profile.coaching ?? 46);
  // Encadrement : un grand programme fait progresser plus vite (poids réglable).
  const coaching = 1 + ((coachingLevel - 50) / 250) * balance.progression.coachingWeight;
  const progression = develop(state.player, rng, {
    age,
    minutesShare,
    fatigue: state.status.fatigue,
    ...(state.personality.style ? { focus: STYLE_ATTRIBUTES[state.personality.style] } : {}),
    multiplier:
      coaching *
      FOCUS_PROGRESS[state.academics.focus] *
      moneyProgressMultiplier(state.finances) *
      disciplineMultiplier(state.personality.discipline) *
      traitProgressFactor(state),
  });

  // Recrutement : à partir de l'été qui suit la saison freshman.
  const starsBefore = state.recruiting.stars;
  let newOffers: Tier[] = [];
  if (state.phase === 'high_school' && (step.yearIndex >= 1 || step.stage === 'summer')) {
    const current =
      state.season && !state.season.playoffs ? sumLines(state.season.games) : undefined;
    const last = state.career.seasons[state.career.seasons.length - 1]?.totals;
    const line = current && current.games > 0 ? current : last;
    const ppg = line && line.games > 0 ? line.pts / line.games : 0;
    const result = updateRecruiting(
      state,
      rng,
      prospectScore(state, playerOverall(state), age, ppg),
    );
    newOffers = result.newOffers;
  }
  return {
    flow,
    ...(dropped ? { dropped } : {}),
    gpaBefore,
    progression,
    newOffers,
    starsBefore,
  };
}

/** Passe à la phase suivante de la saison (et à l'année suivante si besoin). */
function nextStep(state: GameState, content: ContentPack, rng: Rng, stage: string): void {
  state.clock.stepIndex += 1;
  state.clock.turnInStep = 0;
  delete state.clock.extra;
  afterStep(state, stage);
  settleClock(state, content, rng);
}

/**
 * Avance le calendrier après un choix qui a joué `weeks` semaines. Une phase terminée laisse
 * encore la place à un événement incontournable qui l'attend (deux choix de plus au plus).
 */
function advanceClock(state: GameState, content: ContentPack, rng: Rng, weeks: number): void {
  const calendar = phaseCalendar(state, content);
  const step = calendar?.season[state.clock.stepIndex];
  state.clock.turnNumber += 1;
  state.clock.turnInStep += weeks;
  if (step && state.clock.turnInStep >= step.turns) {
    const extra = state.clock.extra ?? 0;
    if (extra < 2 && hasCriticalEvent(state, content, extra + 1)) {
      state.clock.turnInStep = step.turns;
      state.clock.extra = extra + 1;
      return;
    }
    nextStep(state, content, rng, step.stage);
    return;
  }
  settleClock(state, content, rng);
}

/**
 * Joue un choix : test de réussite éventuel, effets, matchs de la semaine, progression,
 * puis tirage du tour suivant. Tout est dans l'état renvoyé, à sauvegarder aussitôt (Ironman).
 */
export function choose(state: GameState, content: ContentPack, optionId: string): GameState {
  if (state.lastOutcome) throw new Error('Le résultat précédent doit être validé avant de rejouer');
  const view = getTurnView(state, content);
  if (view.kind !== 'event') throw new Error('Aucun choix en attente');
  const option = view.event.options.find((o) => o.id === optionId);
  const optionView = view.options.find((o) => o.id === optionId);
  if (!option || !optionView?.available) throw new Error(`Option indisponible : ${optionId}`);

  const next = clone(state);
  const rng = Rng.restore(next.rng.state);
  const overallBefore = playerOverall(next);
  // Équipe au début du tour (ou dernière équipe connue, pendant la draft) : un changement sera annoncé.
  const teamBefore = { team: teamOf(next) ?? next.lastTeamId, phase: next.phase };
  const cashBefore = next.finances.cash;
  // Prix de l'option : payé une fois, avec l'événement comme raison (« Acheter une maison… »).
  const price = optionCost(option);
  if (price > 0)
    recordMoney(next.finances, next.clock.turnNumber + 1, `cost:${view.event.id}`, -price);

  let success: boolean | null = null;
  // Les dépenses certaines sont comprises dans le prix : elles ne sont pas débitées une seconde fois.
  const effects = option.effects.filter((e) => !('money' in e && e.money < 0));
  // Esprit du choix (2.12) : dans sa nature, le test est plus facile ; à contre-nature, plus dur.
  // Sans test, il donne ou coûte un peu de moral.
  const spirit = optionView.spirit;
  if (option.check) {
    const nudge = spirit ? (spirit.stance === 'with' ? NATURE_CHANCE : -NATURE_CHANCE) : 0;
    const chance = Math.min(
      MAX_CHANCE,
      Math.max(MIN_CHANCE, successChance(next, option.check, view.event.scene) + nudge),
    );
    success = rng.float() < chance;
    effects.push(...(success ? option.onSuccess : option.onFailure));
  } else if (spirit) {
    effects.push({
      status: 'morale',
      delta: spirit.stance === 'with' ? NATURE_MORALE : -NATURE_MORALE,
    });
  }
  if (spirit) recordNature(next.personality, spirit.stance, success ?? spirit.stance === 'with');
  const fatigueBefore = next.status.fatigue;
  const changes = applyEffects(next, effects, rng, view.event.id);
  // Caractère du choix : il forge le tempérament et la discipline.
  // (Un moment décisif ne compte pas : tout s'y joue sur l'action.)
  const character = view.event.moment ? undefined : characterOf(option);
  const disciplineBefore = next.personality.discipline;
  recordCharacter(next.personality, character);
  // Écart public : image abîmée, clash avec le coach ou le vestiaire, scandale (vers Bad boy).
  if (
    effects.some(
      (e) =>
        ('image' in e && e.image <= -4) ||
        ('setFlag' in e && e.setFlag.includes('scandal')) ||
        ('relation' in e &&
          (e.relation === 'coach' || e.relation === 'teammates') &&
          e.delta <= -8),
    )
  ) {
    next.personality.scandals = (next.personality.scandals ?? 0) + 1;
  }
  // Un test réussi en playoffs : le chemin du Clutch.
  if (success && view.step.stage === 'postseason') {
    next.personality.clutch = (next.personality.clutch ?? 0) + 1;
  }

  // Options générées : lycée choisi, engagement universitaire.
  let school: School | undefined;
  let commitment: string | undefined;
  let scholarship = false;
  if (view.event.dynamic === 'school_choice') {
    const choice = next.pending?.schools?.find((c) => c.id === optionId);
    school = choice?.school;
    scholarship = choice?.scholarship ?? false;
  } else if (view.event.dynamic === 'commitment') {
    const choice = next.pending?.commits?.find((c) => c.id === optionId);
    if (choice) {
      next.recruiting.committed = choice.target;
      if (choice.teamId) next.recruiting.committedTeam = choice.teamId;
      else delete next.recruiting.committedTeam;
      next.flags.push('committed');
      commitment = choice.teamId ?? choice.target;
    }
  }
  // France : club de la saison des 14 ans, puis carrefour des 15 ans.
  let club: string | undefined;
  let formation: string | undefined;
  // Identité de jeu : choisie une fois pour toutes, avec un premier gain sur ses attributs clés.
  let playStyle: PlayStyle | undefined;
  if (view.event.dynamic === 'play_style') {
    const choice = next.pending?.playStyles?.find((c) => c.id === optionId);
    if (choice) {
      playStyle = choice.style;
      next.personality.style = choice.style;
      for (const id of STYLE_ATTRIBUTES[choice.style]) {
        const before = next.player.attributes[id];
        next.player.attributes[id] = clampRating(before + STYLE_BONUS);
        changes.push({ kind: 'attribute', id, delta: next.player.attributes[id] - before });
      }
      next.flags.push('play_style_chosen', `style_${choice.style}`);
    }
  }
  // Nature (2.12) : choisie une fois pour toutes, au début de la carrière.
  if (view.event.dynamic === 'nature' && optionView.nature) {
    next.personality.nature = optionView.nature;
    next.flags.push('nature_chosen');
  }
  if (view.event.dynamic === 'youth_club_choice') {
    const choice = next.pending?.youthClubs?.find((c) => c.id === optionId);
    if (choice) {
      joinYouthClub(next, choice);
      club = choice.clubId;
      formation = choice.kind;
    }
  } else if (view.event.dynamic === 'euro_offers' || view.event.dynamic === 'loan_offers') {
    const offer = next.pending?.euroOffers?.find((c) => c.id === optionId);
    if (offer) {
      acceptEuroOffer(next, offer);
      club = offer.kind === 'ncaa' || offer.kind === 'nba' ? offer.teamId : offer.clubId;
      formation = offer.kind;
    }
  } else if (view.event.dynamic === 'academy_offers') {
    const offer = next.pending?.academyOffers?.find((c) => c.id === optionId);
    if (offer) {
      const result = acceptAcademyOffer(next, offer, rng);
      club = result.joined;
      formation = offer.kind;
      if (result.success !== undefined) {
        success = result.success;
        formation = result.success ? 'trials_success' : 'trials_failure';
      }
    }
  }
  // Transfer portal : le joueur rejoindra sa nouvelle université à la prochaine saison.
  let college: CollegeState | undefined;
  if (view.event.dynamic === 'transfer_portal') {
    college = next.pending?.transfers?.find((c) => c.id === optionId)?.college;
    if (college) {
      next.college = college;
      next.player.identity.homeRegion = college.region;
      next.relations.coach = 0;
      next.relations.teammates = 0;
      next.flags.push('transferred_college');
    }
  }
  // Free agency : contrat signé, ou sortie (étranger, retraite).
  let contract: Contract | undefined;
  let trade: string | undefined;
  let tradeInfo: Pick<TeamChange, 'reason' | 'counterpart'> | undefined;
  let injury: Outcome['injury'];
  // Forcer quand on est déjà épuisé : le corps peut lâcher.
  if (fatigueBefore >= EXHAUSTION && addsFatigue(effects) && rng.chance(0.3)) {
    const hurt = inflictInjury(next, rng, 'minor');
    injury = { severity: hurt.severity, games: hurt.games };
    changes.push(...hurt.changes);
  }
  if (view.event.dynamic === 'free_agency') {
    const offer = next.pending?.offers?.find((c) => c.id === optionId);
    next.flags = next.flags.filter((f) => f !== 'free_agent');
    if (offer?.contract) {
      if (offer.contract.teamId !== next.pro.contract?.teamId) {
        next.flags.push('changed_team');
        next.relations.coach = 0;
        next.relations.teammates = 0;
      }
      contract = offer.contract;
      next.pro.contract = contract;
      next.flags.push('new_contract');
      if (offer.teamStrength !== undefined) next.pro.teamRating = offer.teamStrength;
    } else if (offer?.exit) {
      next.flags.push(offer.exit === 'overseas' ? 'contract_overseas' : 'retire');
      // Aucune équipe NBA n'a fait d'offre : la sortie est subie.
      if (!next.pending?.offers?.some((o) => o.contract)) next.flags.push('no_offers');
    }
  }
  // Sponsors : contrat signé, ou négociation sur la meilleure offre.
  let sponsor: Outcome['sponsor'];
  if (view.event.dynamic === 'sponsor_offer') {
    const offers = next.pending?.sponsorOffers ?? [];
    const offer = offers.find((c) => c.id === optionId);
    next.flags = next.flags.filter((f) => f !== 'sponsor_interest');
    let signed: SponsorContract | undefined = offer?.contract;
    if (offer?.negotiate) {
      success = rng.float() < successChance(next, NEGOTIATION_CHECK);
      const best = bestOffer(offers);
      // Réussite : la marque surenchérit ; échec : les marques se retirent.
      signed =
        success && best
          ? { ...best, annual: Math.round((best.annual * NEGOTIATION_RAISE) / 10_000) * 10_000 }
          : undefined;
    }
    if (signed) {
      signSponsor(next, signed);
      sponsor = { signed };
      if (signed.signature) {
        next.story.queue.push({
          eventId: 'sp.signature_launch',
          dueTurn: next.clock.turnNumber + 2,
        });
      }
    }
  }
  // Sélection nationale : tournoi joué, ou convocation déclinée.
  let tournament: TournamentRecord | undefined;
  for (const effect of effects) {
    if ('nationalTeam' in effect) {
      tournament = playTournament(next, rng, effect.nationalTeam);
      if (tournament) {
        const fame = { gold: 8, silver: 5, bronze: 3 }[tournament.medal ?? 'gold'];
        changes.push(
          ...applyEffects(next, [
            { status: 'reputation', delta: tournament.medal ? fame : 1 },
            {
              status: 'morale',
              delta: tournament.medal === 'gold' ? 8 : tournament.medal ? 4 : -3,
            },
          ]),
        );
      }
    } else if ('declineNationalTeam' in effect) {
      declineNationalTeam(next);
    }
  }
  for (const effect of effects) {
    if ('sponsorRaise' in effect) {
      raiseMainContract(next, effect.sponsorRaise);
    } else if ('sponsorSwitch' in effect) {
      const switched = switchShoeBrand(next, rng);
      if (switched) {
        recordLedger(
          next.finances,
          next.clock.turnNumber + 1,
          'sponsor_penalty',
          -switched.penalty,
        );
        sponsor = { signed: switched.contract, penalty: switched.penalty };
      }
    }
  }
  for (const effect of effects) {
    if ('extension' in effect) {
      const extension = extensionContract(next, effect.extension, ageNow(next));
      if (extension) {
        contract = extension;
        next.pro.contract = extension;
        next.flags.push('new_contract');
      }
      next.flags = next.flags.filter((f) => f !== 'extension_eligible');
    } else if ('trade' in effect && next.pro.contract) {
      // Transfert : nouvelle équipe, nouveau vestiaire, nouvelle ambition.
      const oldStrength = next.season?.teamRating ?? next.pro.teamRating;
      const previousRole = next.season?.role;
      tradeInfo = { counterpart: tradeCounterpart(next) };
      trade = tradeDestination(next, rng);
      next.pro.contract.teamId = trade;
      const strength = teamStrength(rng);
      tradeInfo.reason = tradeReason(previousRole, oldStrength, strength, ageNow(next));
      if (next.season) {
        next.season.teamRating = strength;
        next.season.rosterRating = strength + NBA_ROSTER_OFFSET;
      } else next.pro.teamRating = strength;
      next.relations.coach = 0;
      next.relations.teammates = 0;
      next.flags.push('traded');
    } else if ('euroExtension' in effect && next.europe?.contract?.kind === 'pro') {
      const current = next.europe.contract;
      current.years += effect.euroExtension;
      current.salary = Math.round((current.salary * 1.15) / 1_000) * 1_000;
      next.flags.push('euro_extended');
    } else if ('injure' in effect) {
      const hurt = inflictInjury(next, rng, effect.injure);
      injury = { severity: hurt.severity, games: hurt.games };
      changes.push(...hurt.changes);
    } else if ('heal' in effect && next.pro.injury) {
      next.pro.injury.gamesLeft = Math.max(0, next.pro.injury.gamesLeft - effect.heal);
      if (next.pro.injury.gamesLeft === 0) healInjury(next);
    }
  }
  for (const effect of effects) {
    if ('transferSchool' in effect) {
      // Un programme qui fait venir le joueur prend en charge ses frais.
      school = transferTarget(next, rng, effect.transferSchool) ?? school;
      scholarship = true;
    }
  }
  if (school) {
    const isTransfer = next.school !== undefined;
    next.school = school;
    next.finances.scholarship = scholarship;
    next.player.identity.homeRegion = school.region;
    if (!next.flags.includes('school_chosen')) next.flags.push('school_chosen');
    if (isTransfer) {
      // Nouveau lycée : tout est à reconstruire avec le coach et les coéquipiers.
      next.relations.coach = 0;
      next.relations.teammates = 0;
      next.flags.push('transferred');
    }
  }

  // Les semaines du choix (depuis la 2.6, un choix en fait jouer plusieurs) : matchs, argent,
  // fatigue, études, progression et recrutement, semaine après semaine, comme avant.
  // Un moment décisif se joue sur une semaine, prise sur la phase en cours.
  // Le choix de la nature (2.12) se joue hors du temps : aucune semaine, aucun match.
  const timeless = view.event.dynamic === 'nature';
  const weeks = timeless
    ? 0
    : view.event.moment
      ? Math.min(1, Math.max(0, view.step.turns - next.clock.turnInStep))
      : weeksForChoice(view.step, next.clock.turnInStep);
  const momentBoardShown = view.event.moment ? next.pending?.moment : undefined;
  if (view.event.moment && next.season) next.season.moment = 'done';
  const firstWeek = next.clock.turnInStep;
  const gpaBefore = next.academics.gpa;
  const games: GameRecord[] = [];
  let summary: SeasonRecord | undefined;
  const seasonAwardsWon: string[] = [];
  const progression: Change[] = [];
  let newOffers: Tier[] = [];
  let stars: { before: number; after: number } | undefined;
  let flow: { delta: number; cancelled: ServiceId[] } = { delta: 0, cancelled: [] };
  let ineligible = false;
  const merge = (list: Change[], added: readonly Change[]) => {
    for (const change of added) {
      const existing = list.find((c) => c.kind === change.kind && c.id === change.id);
      if (existing) existing.delta += change.delta;
      else list.push({ ...change });
    }
  };
  for (let w = 0; w < weeks; w++) {
    next.clock.turnInStep = firstWeek + w;
    if (w > 0) syncDate(next, content);
    // Les effets de match d'un choix (« jouer blessé »…) ne valent que pour sa première semaine.
    const seasonTurn = playSeason(next, view.step, rng, matchEffectsOf(w === 0 ? effects : []));
    games.push(...seasonTurn.games);
    if (seasonTurn.summary) summary = seasonTurn.summary;
    if (seasonTurn.awards) seasonAwardsWon.push(...seasonTurn.awards);
    // Objectif du coach : récompense ou sanction à la fin de la saison.
    if (seasonTurn.summary?.objective) {
      merge(changes, applyEffects(next, objectiveEffects(next, seasonTurn.summary.objective.met)));
    }
    if (seasonTurn.injury) {
      injury = seasonTurn.injury;
      changes.push(...(seasonTurn.injuryChanges ?? []));
    }
    merge(changes, applyEffects(next, weekAftermath(next, seasonTurn.games)));
    const week = liveWeek(next, content, rng, view.step);
    flow = {
      delta: flow.delta + week.flow.delta,
      cancelled: [...flow.cancelled, ...week.flow.cancelled],
    };
    if (week.dropped) sponsor = { ...sponsor, dropped: week.dropped };
    ineligible ||=
      (next.phase === 'high_school' || next.phase === 'ncaa') &&
      seasonTurn.games.length > 0 &&
      week.gpaBefore < 2 &&
      seasonTurn.games.every((g) => g.line.min === 0);
    merge(progression, week.progression);
    newOffers = [...newOffers, ...week.newOffers];
    if (week.starsBefore !== next.recruiting.stars) {
      stars = { before: stars?.before ?? week.starsBefore, after: next.recruiting.stars };
    }
  }
  // Moment décisif : le match décidé reprend le score du tableau d'affichage, et sa fin.
  if (momentBoardShown) {
    const game = games.find((g) => g.featured);
    if (game) settleMomentScore(game, momentBoardShown);
  }
  next.clock.turnInStep = firstWeek;
  // Les étoiles revenues à leur niveau de départ ne sont pas annoncées.
  if (stars && stars.before === stars.after) stars = undefined;
  const seasonTurn = { awards: seasonAwardsWon.length > 0 ? seasonAwardsWon : undefined };
  // Soirée de draft : la cote du joueur (après ce choix) décide de son rang et de son équipe.
  let draft: Outcome['draft'];
  if (
    view.step.stage === 'draft_night' &&
    !next.pro.draft &&
    !next.pro.undrafted &&
    !next.flags.includes('withdrew_draft')
  ) {
    next.flags.push('went_through_draft');
    const result = runDraft(next, rng);
    if (result) {
      next.pro.draft = result;
      next.flags.push(result.round === 1 ? 'drafted_r1' : 'drafted_r2');
      if (result.pick <= 45) next.flags.push('drafted_early_r2');
      draft = result;
    } else {
      next.pro.undrafted = true;
      next.flags.push('undrafted');
      draft = { undrafted: true };
    }
  }

  const turn = next.clock.turnNumber + 1;
  const seen = next.story.seen[view.event.id];
  next.story.seen[view.event.id] = {
    count: (seen?.count ?? 0) + 1,
    lastTurn: next.clock.turnNumber,
  };
  next.story.queue = next.story.queue.filter(
    (q) => !(q.eventId === view.event.id && q.dueTurn <= next.clock.turnNumber),
  );
  next.log.push({ turn, eventId: view.event.id, optionId, success });
  const eventAwards = effects.flatMap((e) => ('award' in e ? [e.award] : []));

  const outcome: Outcome = {
    turn,
    eventId: view.event.id,
    optionId,
    success,
    changes: changes.filter((c) => c.delta !== 0),
    ...(games.length > 0 ? { games } : {}),
    ...(summary ? { seasonSummary: summary } : {}),
    ...(progression.length > 0 ? { progression } : {}),
    overall: { before: overallBefore, after: playerOverall(next) },
    ...(school ? { school } : {}),
    ...(college ? { college } : {}),
    ...(club ? { club } : {}),
    ...(formation ? { formation } : {}),
    ...(draft ? { draft } : {}),
    ...(contract ? { contract } : {}),
    ...(trade ? { trade } : {}),
    ...(tournament ? { tournament } : {}),
    ...(sponsor ? { sponsor } : {}),
    ...(injury ? { injury } : {}),
    ...(seasonTurn.awards || eventAwards.length > 0
      ? { awards: [...eventAwards, ...(seasonTurn.awards ?? [])] }
      : {}),
    ...(commitment ? { commitment } : {}),
    ...(newOffers.length > 0 ? { newOffers } : {}),
    ...(stars ? { stars } : {}),
    ...(ineligible ? { ineligible } : {}),
    ...(next.finances.cash !== cashBefore || flow.cancelled.length > 0
      ? {
          money: {
            delta: next.finances.cash - cashBefore,
            cancelled: flow.cancelled,
            entries: next.finances.ledger.filter((e) => e.turn === turn),
          },
        }
      : {}),
    ...(character ? { character } : {}),
    ...(momentBoardShown ? { moment: momentBoardShown } : {}),
    ...(playStyle ? { playStyle } : {}),
    ...(spirit ? { spirit } : {}),
    ...(view.event.dynamic === 'nature' && optionView.nature ? { nature: optionView.nature } : {}),
    // Le retour lent vers 50 reste en coulisses : seule une discipline bougée par le choix s'affiche.
    ...(character && Math.round(next.personality.discipline) !== Math.round(disciplineBefore)
      ? {
          discipline: {
            before: Math.round(disciplineBefore),
            after: Math.round(next.personality.discipline),
          },
        }
      : {}),
    ...(Math.abs(next.academics.gpa - gpaBefore) >= 0.01
      ? { gpa: { before: gpaBefore, after: next.academics.gpa } }
      : {}),
  };
  next.lastOutcome = outcome;

  // Hors du temps, le calendrier ne bouge pas : seul le compteur de choix avance.
  if (timeless) next.clock.turnNumber += 1;
  else advanceClock(next, content, rng, weeks);
  syncDate(next, content);
  // L'équipe est constituée dès l'entrée en saison régulière (affichée dans la ligne de contexte).
  let upcoming = currentStep(next, content);
  if (upcoming?.stage === 'regular_season' && !next.season) {
    beginRegularSeason(next, rng, upcoming.games ?? 0, upcoming.yearIndex);
  }
  // Rythme (2.13) : une phase « folded » (les playoffs) se joue dans ce choix, et le bilan suit.
  // Elle garde son propre choix pour une vraie décision, ou selon sa chance (`spotlight`),
  // réduite quand l'équipe a manqué les playoffs.
  const spotlight = upcoming?.folded
    ? (upcoming.spotlight ?? 0) * (qualifiedForPlayoffs(next) ? 1 : MISSED_PLAYOFFS_SPOTLIGHT)
    : 0;
  if (
    !timeless &&
    upcoming?.folded &&
    next.clock.turnInStep === 0 &&
    !next.clock.extra &&
    !hasDecision(next, content) &&
    !(spotlight > 0 && rng.chance(spotlight))
  ) {
    const foldedGames: GameRecord[] = [];
    const foldedProgression: Change[] = [...(outcome.progression ?? [])];
    for (let w = 0; w < upcoming.turns; w++) {
      next.clock.turnInStep = w;
      syncDate(next, content);
      const week = playSeason(next, upcoming, rng, matchEffectsOf([]));
      foldedGames.push(...week.games);
      if (week.summary) {
        outcome.seasonSummary = week.summary;
        if (week.summary.objective) {
          merge(
            outcome.changes,
            applyEffects(next, objectiveEffects(next, week.summary.objective.met)),
          );
        }
      }
      if (week.awards) outcome.awards = [...(outcome.awards ?? []), ...week.awards];
      if (week.injury) {
        outcome.injury = week.injury;
        merge(outcome.changes, week.injuryChanges ?? []);
      }
      merge(outcome.changes, applyEffects(next, weekAftermath(next, week.games)));
      const life = liveWeek(next, content, rng, upcoming);
      if (life.dropped) outcome.sponsor = { ...outcome.sponsor, dropped: life.dropped };
      merge(foldedProgression, life.progression);
      if (life.newOffers.length > 0)
        outcome.newOffers = [...(outcome.newOffers ?? []), ...life.newOffers];
    }
    if (foldedGames.length > 0) outcome.games = [...(outcome.games ?? []), ...foldedGames];
    if (foldedProgression.length > 0) outcome.progression = foldedProgression;
    nextStep(next, content, rng, upcoming.stage);
    syncDate(next, content);
    outcome.changes = outcome.changes.filter((c) => c.delta !== 0);
    outcome.overall = { before: overallBefore, after: playerOverall(next) };
    if (next.finances.cash !== cashBefore) {
      outcome.money = {
        delta: next.finances.cash - cashBefore,
        cancelled: outcome.money?.cancelled ?? [],
        entries: next.finances.ledger.filter((e) => e.turn === turn),
      };
    }
    upcoming = currentStep(next, content);
  }
  // Premières semaines de la phase suivante, jouées avec ce choix : le prochain choix tombe en
  // pleine saison (série en cours, statistiques, rôle).
  if (!timeless && upcoming?.lead && next.clock.turnInStep === 0 && !next.clock.extra) {
    const lead = Math.min(upcoming.lead, upcoming.turns - 1);
    const leadGames: GameRecord[] = [];
    const leadProgression: Change[] = [...(outcome.progression ?? [])];
    for (let w = 0; w < lead; w++) {
      next.clock.turnInStep = w;
      syncDate(next, content);
      const week = playSeason(next, upcoming, rng, matchEffectsOf([]));
      leadGames.push(...week.games);
      if (week.injury) {
        outcome.injury = week.injury;
        merge(outcome.changes, week.injuryChanges ?? []);
      }
      merge(outcome.changes, applyEffects(next, weekAftermath(next, week.games)));
      const life = liveWeek(next, content, rng, upcoming);
      if (life.dropped) outcome.sponsor = { ...outcome.sponsor, dropped: life.dropped };
      merge(leadProgression, life.progression);
      if (life.newOffers.length > 0)
        outcome.newOffers = [...(outcome.newOffers ?? []), ...life.newOffers];
    }
    next.clock.turnInStep = lead;
    syncDate(next, content);
    if (leadGames.length > 0) outcome.games = [...(outcome.games ?? []), ...leadGames];
    if (leadProgression.length > 0) outcome.progression = leadProgression;
    outcome.changes = outcome.changes.filter((c) => c.delta !== 0);
    outcome.overall = { before: overallBefore, after: playerOverall(next) };
    if (next.finances.cash !== cashBefore) {
      outcome.money = {
        delta: next.finances.cash - cashBefore,
        cancelled: outcome.money?.cancelled ?? [],
        entries: next.finances.ledger.filter((e) => e.turn === turn),
      };
    }
  }
  // Changement d'équipe pendant le tour (transfert, signature, nouvelle saison ailleurs) : annoncé.
  // Traits gagnés pendant le tour : annoncés dans le résultat.
  const traits: TraitId[] = earnTraits(next);
  if (traits.includes('bad_boy')) {
    next.status.reputation = Math.min(100, next.status.reputation + 10);
  }
  if (traits.length > 0) outcome.traits = traits;
  const teamChange = detectTeamChange(teamBefore, next, tradeInfo);
  if (teamChange) outcome.teamChange = teamChange;
  const teamNow = teamOf(next);
  if (teamNow) next.lastTeamId = teamNow;
  drawNext(next, content, rng);
  next.rng.state = rng.snapshot();
  return next;
}

/** Le joueur a lu le résultat : on passe au tour suivant. */
export function acknowledgeOutcome(state: GameState): GameState {
  if (!state.lastOutcome) return state;
  const next = clone(state);
  delete next.lastOutcome;
  return next;
}
