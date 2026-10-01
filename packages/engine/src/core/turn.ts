import { successChance } from '../events/check';
import { matches } from '../events/conditions';
import { currentStep, phaseCalendar } from '../events/context';
import { transferChoices, type CollegeState } from '../career/college';
import { afterStep, endOfYear, enterGLeague } from '../career/transitions';
import { runDraft } from '../career/draftNight';
import { applyEffects } from '../events/effects';
import type { CalendarStep, ContentPack, Effect, EventOption, GameEvent } from '../events/schema';
import { selectEvent } from '../events/select';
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
import { commitChoices, prospectScore, updateRecruiting, type Tier } from '../player/recruiting';
import { schoolChoices, transferTarget, type School } from '../player/school';
import { MINUTES_BY_ROLE } from '../season/role';
import {
  atLargeBid,
  finishSeason,
  playCollegePostseason,
  playPlayoffs,
  playRegularGames,
  playerOverall,
  qualifies,
  startSeason,
  type MatchEffects,
} from '../season/season';
import { totals as sumLines } from '../season/season';
import type { GameRecord, SeasonRecord } from '../season/types';
import { gamesForTurn, turnDate } from './calendar';
import { clone } from './clone';
import { exactAgeOn } from './date';
import { Rng } from './rng';
import type { GameState, Outcome } from './state';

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
  /** Prix de l'option (USD). */
  cost?: number;
  /** Option générée : engagement universitaire (et université précise). */
  commit?: string;
  commitTeam?: string;
  /** Option générée : transfert universitaire (absent : rester). */
  transfer?: CollegeState;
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

/** Tire le prochain événement et l'enregistre dans l'état (modifié en place). */
function drawNext(state: GameState, content: ContentPack, rng: Rng): void {
  const event = currentStep(state, content) ? selectEvent(state, content, rng) : undefined;
  if (!event) {
    state.pending = null;
    return;
  }
  state.pending = { eventId: event.id };
  // Événements dynamiques : les options sont générées maintenant et sauvegardées (Ironman).
  if (event.dynamic === 'school_choice') {
    state.pending.schools = schoolChoices(state, rng, playerOverall(state));
  } else if (event.dynamic === 'commitment') {
    state.pending.commits = commitChoices(state);
  } else if (event.dynamic === 'transfer_portal') {
    const last = state.career.seasons[state.career.seasons.length - 1]?.totals;
    const ppg = last && last.games > 0 ? last.pts / last.games : 0;
    state.pending.transfers = transferChoices(state, rng, ppg);
  }
}

/** Passe les fins d'année en attente (sauvegarde migrée, fin de phase). */
function settleClock(state: GameState, content: ContentPack, rng: Rng): void {
  // Ancienne voie pro (0.8) : elle passe désormais par la G League.
  if (state.phase === 'pro_pending') enterGLeague(state, rng, 'g_league');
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
    options: event.options.flatMap((o): OptionView[] => {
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
      if (event.dynamic === 'transfer_portal') {
        const choice = state.pending?.transfers?.find((c) => c.id === o.id);
        return choice
          ? [{ id: o.id, available: true, ...(choice.college ? { transfer: choice.college } : {}) }]
          : [];
      }
      return [
        {
          id: o.id,
          available:
            (!o.requires || matches(o.requires, state, step)) &&
            (o.cost === undefined || state.finances.cash >= o.cost),
          odds: o.check ? oddsOf(successChance(state, o.check)) : undefined,
          ...(o.cost ? { cost: o.cost } : {}),
        },
      ];
    }),
  };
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
  const program = state.phase === 'ncaa' ? state.college : state.school;
  const exposure = 0.6 + (program?.profile.exposure ?? 45) / 125;
  const reputation = Math.round(Math.max(0, Math.min(5, (ppg - 8) / 4)) * levelFactor * exposure);
  const minutes = games.reduce((s, g) => s + g.line.min, 0);
  return [
    { status: 'morale', delta: morale },
    { status: 'reputation', delta: reputation },
    { status: 'fatigue', delta: Math.round(minutes / 25) },
  ];
}

/** Matchs du tour selon la phase de la saison. */
function playSeason(
  state: GameState,
  step: CalendarStep,
  rng: Rng,
  effects: MatchEffects,
): { games: GameRecord[]; summary?: SeasonRecord } {
  if (step.stage === 'regular_season') {
    state.season ??= startSeason(state, rng, step.games ?? 0, step.yearIndex);
    const games = playRegularGames(state, rng, gamesForTurn(step, state.clock.turnInStep), effects);
    if (state.clock.turnInStep === step.turns - 1) {
      const end = ['playoffs_qualified', 'playoffs_missed', 'march_madness', 'no_tournament'];
      state.flags = state.flags.filter((f) => !end.includes(f));
      if (state.phase === 'ncaa')
        state.flags.push(atLargeBid(state) ? 'march_madness' : 'no_tournament');
      else state.flags.push(qualifies(state.season) ? 'playoffs_qualified' : 'playoffs_missed');
    }
    return { games };
  }
  if (step.stage === 'postseason' && state.season && !state.season.playoffs) {
    const games =
      state.phase === 'ncaa'
        ? playCollegePostseason(state, rng, effects)
        : playPlayoffs(state, rng, effects);
    const summary = finishSeason(state, step.schoolYear);
    state.career.seasons.push(summary);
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
  if (playerOverall(state) >= 70 || ppg >= 20 || state.pro.callUps > 0)
    state.flags.push('nba_interest');
  const age = exactAgeOn(
    state.player.identity.birthDate,
    state.clock.date ?? `${state.clock.season.slice(0, 4)}-04-01`,
  );
  // Un seul passage par la draft : un non-drafté devient ensuite agent libre.
  if (!state.pro.draft && !state.pro.undrafted && age >= 19) state.flags.push('draft_eligible_gl');
}

/** Avance le calendrier d'un tour ; change de saison si besoin. */
function advanceClock(state: GameState, content: ContentPack, rng: Rng): void {
  const calendar = phaseCalendar(state, content);
  const step = calendar?.season[state.clock.stepIndex];
  state.clock.turnNumber += 1;
  state.clock.turnInStep += 1;
  if (step && state.clock.turnInStep >= step.turns) {
    state.clock.stepIndex += 1;
    state.clock.turnInStep = 0;
    afterStep(state, step.stage);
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
  const cashBefore = next.finances.cash;
  if (option.cost) recordMoney(next.finances, next.clock.turnNumber + 1, 'cost', -option.cost);

  let success: boolean | null = null;
  const effects = [...option.effects];
  if (option.check) {
    success = rng.float() < successChance(next, option.check);
    effects.push(...(success ? option.onSuccess : option.onFailure));
  }
  const changes = applyEffects(next, effects);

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

  const { games, summary } = playSeason(next, view.step, rng, matchEffectsOf(effects));

  // Soirée de draft : la cote du joueur (après ce choix) décide de son rang et de son équipe.
  let draft: Outcome['draft'];
  if (view.step.stage === 'draft_night' && !next.pro.draft && !next.pro.undrafted) {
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
  for (const change of applyEffects(next, weekAftermath(next, games))) {
    const existing = changes.find((c) => c.kind === change.kind && c.id === change.id);
    if (existing) existing.delta += change.delta;
    else changes.push(change);
  }
  // Argent du tour : argent de poche, petit boulot, services ; effets du job et du kiné.
  const flow = cashFlow(next, next.clock.turnNumber + 1);
  if (next.finances.job)
    next.status.fatigue = Math.min(100, next.status.fatigue + JOB_FATIGUE[next.finances.job]);
  const recovery =
    FATIGUE_RECOVERY + (next.finances.services.includes('physio') ? PHYSIO_RECOVERY : 0);
  next.status.fatigue = Math.max(0, next.status.fatigue - recovery);

  // Scolarité : la moyenne évolue pendant l'année scolaire (pas l'été).
  const gpaBefore = next.academics.gpa;
  if (view.step.stage !== 'summer') {
    const tutor = next.finances.services.includes('tutor') ? TUTOR_GPA : 0;
    applyGpa(next.academics, gpaDrift(next, rng) + tutor);
  }
  const ineligible = games.length > 0 && gpaBefore < 2 && games.every((g) => g.line.min === 0);

  const age = Math.floor(
    exactAgeOn(next.player.identity.birthDate, next.clock.date ?? '2026-09-01'),
  );
  const minutesShare = next.season ? MINUTES_BY_ROLE[next.season.role] / 32 : 0.3; // part du temps de jeu
  const program = next.phase === 'ncaa' ? next.college : next.school;
  const coaching = 0.8 + (program?.profile.coaching ?? 46) / 250;
  const progression = develop(next.player, rng, {
    age,
    minutesShare,
    fatigue: next.status.fatigue,
    multiplier:
      coaching * FOCUS_PROGRESS[next.academics.focus] * moneyProgressMultiplier(next.finances),
  });

  // Recrutement : à partir de l'été qui suit la saison freshman.
  let newOffers: Tier[] = [];
  let stars: { before: number; after: number } | undefined;
  if (next.phase === 'high_school' && (view.step.yearIndex >= 1 || view.step.stage === 'summer')) {
    const current = next.season && !next.season.playoffs ? sumLines(next.season.games) : undefined;
    const last = next.career.seasons[next.career.seasons.length - 1]?.totals;
    const line = current && current.games > 0 ? current : last;
    const ppg = line && line.games > 0 ? line.pts / line.games : 0;
    const result = updateRecruiting(next, rng, prospectScore(next, playerOverall(next), age, ppg));
    newOffers = result.newOffers;
    if (result.starsBefore !== next.recruiting.stars) {
      stars = { before: result.starsBefore, after: next.recruiting.stars };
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
    ...(draft ? { draft } : {}),
    ...(commitment ? { commitment } : {}),
    ...(newOffers.length > 0 ? { newOffers } : {}),
    ...(stars ? { stars } : {}),
    ...(ineligible ? { ineligible } : {}),
    ...(next.finances.cash !== cashBefore || flow.cancelled.length > 0
      ? { money: { delta: next.finances.cash - cashBefore, cancelled: flow.cancelled } }
      : {}),
    ...(Math.abs(next.academics.gpa - gpaBefore) >= 0.01
      ? { gpa: { before: gpaBefore, after: next.academics.gpa } }
      : {}),
  };
  next.lastOutcome = outcome;

  advanceClock(next, content, rng);
  syncDate(next, content);
  // L'équipe est constituée dès l'entrée en saison régulière (affichée dans la ligne de contexte).
  const upcoming = currentStep(next, content);
  if (upcoming?.stage === 'regular_season' && !next.season) {
    next.season = startSeason(next, rng, upcoming.games ?? 0, upcoming.yearIndex);
  }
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
