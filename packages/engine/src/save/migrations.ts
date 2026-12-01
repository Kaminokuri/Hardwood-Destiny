import { INITIAL_STATUS, initialRelations } from '../core/initial';
import { nextSeason } from '../core/season';
import { initialFinances } from '../player/finances';
import { INITIAL_NCAA } from '../career/us/college';
import { INITIAL_PRO } from '../career/pro/pro';
import { INITIAL_SPONSORS } from '../career/pro/sponsors';
import type { FamilyBackground } from '../player/player';
import { SCHEMA_VERSION } from '../core/state';
import { initialPersonality } from '../player/personality';
import type { Adolescence, Entourage, Origin } from '../player/player';
import { SaveError } from './errors';

type RawState = { meta?: { schemaVersion?: unknown } } & Record<string, unknown>;
type Migration = (state: RawState) => RawState;

/** Ancienne identité (avant la 2.4) : milieu choisi, style de vie et entourage à cinq choix. */
export interface LegacyIdentity {
  background: FamilyBackground;
  lifestyle: string;
  entourage: string;
}

/** Entourage d'avant la 2.4 → entourage actuel (famille, agent, bande du quartier). */
export function legacyEntourage(entourage: string): Entourage {
  if (entourage === 'aau_mentor') return 'agent';
  if (entourage === 'distant_family') return 'crew';
  return 'family';
}

/** Choix de création d'avant la 2.4 → parcours d'origine et adolescence. */
export function legacyCreation(identity: LegacyIdentity): {
  origin: Origin;
  adolescence: Adolescence;
} {
  const origin: Origin =
    identity.lifestyle === 'streetballer' || identity.background === 'modest'
      ? 'playground'
      : identity.entourage === 'former_player_brother'
        ? 'pro_parent'
        : 'academy';
  const adolescence: Adolescence =
    identity.lifestyle === 'gym_rat'
      ? 'pro_hygiene'
      : identity.lifestyle === 'showman' || identity.lifestyle === 'carefree'
        ? 'good_life'
        : 'balanced';
  return { origin, adolescence };
}

/**
 * Migrations d'un format de sauvegarde vers le suivant, indexées par version de départ.
 * `null` : aucune migration possible (les sauvegardes de cette version ne peuvent pas être reprises).
 */
const MIGRATIONS: Record<number, Migration | null> = {
  // 0.1 → 0.2 : la sauvegarde 0.1 ne contient pas encore de joueur.
  1: null,
  // 0.2 → 0.3 : nouvelle création (nationalité, lieu de naissance, style de vie, entourage).
  2: null,
  // 0.3 → 0.4 : ajout des jauges, relations, drapeaux et de l'historique des choix.
  3: (state) => {
    const player = state.player as { identity: { entourage: string } };
    const clock = state.clock as Record<string, unknown>;
    return {
      ...state,
      meta: { ...(state.meta as object), schemaVersion: 4 },
      clock: { ...clock, calendarIndex: 0, turnInStep: 0 },
      status: { ...INITIAL_STATUS },
      relations: initialRelations(legacyEntourage(player.identity.entourage)),
      flags: [],
      story: { seen: {}, queue: [] },
      log: [],
    };
  },
  // 0.4 → 0.5 : vraies saisons. La présaison passe de 8 à 2 tours : une carrière avancée
  // reprend au début de la saison régulière, avec ses choix et souvenirs intacts.
  4: (state) => {
    const clock = state.clock as { turnInStep: number; calendarIndex: number };
    const inRegularSeason = clock.calendarIndex > 0 || clock.turnInStep >= 2;
    return {
      ...state,
      meta: { ...(state.meta as object), schemaVersion: 5 },
      clock: {
        ...clock,
        calendarIndex: inRegularSeason ? 1 : 0,
        turnInStep: inRegularSeason ? 0 : clock.turnInStep,
      },
      career: { seasons: [] },
      // Plus de « fin de contenu » : un nouveau tour sera préparé.
      pending: state.pending === null ? undefined : state.pending,
    };
  },
  // 0.5 → 0.6 : lycées, scolarité, recrutement, 4 années. La carrière continue dans le lycée
  // public du quartier, et une saison freshman terminée enchaîne sur l'année sophomore.
  5: (state) => {
    const player = state.player as { identity: { birthPlace: { region: string; cityId: string } } };
    const home = player.identity.birthPlace;
    const renameOpponent = (items: unknown) =>
      Array.isArray(items)
        ? items.map(({ opponentCityId, ...rest }: Record<string, unknown>) => ({
            ...rest,
            opponentId: opponentCityId ?? rest.opponentId,
          }))
        : items;
    const clock = state.clock as { season: string; calendarIndex: number };
    let season = state.season as Record<string, unknown> | undefined;
    let flags = [...(state.flags as string[]), 'school_chosen'];
    // En 0.5, le contenu s'arrêtait après l'été freshman (4 phases) : on passe à la saison suivante.
    const freshmanDone = clock.calendarIndex >= 4;
    if (freshmanDone) {
      season = undefined;
      flags = flags.filter((f) => !f.startsWith('playoffs_'));
    }
    const outcome = state.lastOutcome as Record<string, unknown> | undefined;
    const { season: _drop, ...rest } = state;
    void _drop;
    return {
      ...rest,
      meta: { ...(state.meta as object), schemaVersion: 6 },
      clock: freshmanDone ? { ...clock, season: nextSeason(clock.season) } : clock,
      school: {
        id: `local.${home.cityId}.public`,
        kind: 'local',
        type: 'public',
        region: home.region,
        cityId: home.cityId,
        profile: { coaching: 46, exposure: 38, level: 46, depth: 42 },
        tuition: 0,
      },
      academics: { gpa: 3, focus: 'balanced', yearGpas: freshmanDone ? [3] : [] },
      recruiting: { stars: 0, score: 0, offers: [] },
      flags,
      ...(season
        ? {
            season: {
              ...season,
              games: renameOpponent(season.games),
              schedule: renameOpponent(season.schedule),
            },
          }
        : {}),
      ...(outcome
        ? {
            lastOutcome: {
              ...outcome,
              ...(outcome.games ? { games: renameOpponent(outcome.games) } : {}),
            },
          }
        : {}),
      pending: state.pending === null ? undefined : state.pending,
    };
  },
  // 0.6 → 0.7 : l'argent. Le joueur démarre avec l'épargne de départ de son milieu ;
  // un petit boulot pris en 0.6 (drapeau) devient un vrai job.
  6: (state) => {
    const player = state.player as { identity: { background: FamilyBackground } };
    const finances = initialFinances(player.identity.background);
    if ((state.flags as string[]).includes('part_time_job')) finances.job = 'fast_food';
    // Les programmes rejoints avant l'arrivée de l'argent sont considérés comme financés.
    finances.scholarship = true;
    return { ...state, meta: { ...(state.meta as object), schemaVersion: 7 }, finances };
  },
  // 0.7 → 0.8 : calendrier par phases (année + phase de la saison) et université.
  // Le lycée avait 4 phases par an ; une carrière qui avait fini le lycée part à l'université.
  7: (state) => {
    const { calendarIndex, ...clock } = state.clock as { calendarIndex: number } & Record<
      string,
      unknown
    >;
    const yearIndex = Math.min(3, Math.floor(calendarIndex / 4));
    const stepIndex = calendarIndex >= 16 ? 4 : calendarIndex % 4;
    return {
      ...state,
      meta: { ...(state.meta as object), schemaVersion: 8 },
      clock: { ...clock, yearIndex, stepIndex },
      ncaa: { ...INITIAL_NCAA },
      pending: state.pending === null ? undefined : state.pending,
    };
  },
  // 0.8 → 0.9 : carrière pro. Un joueur qui attendait la draft la vit maintenant (en juin de
  // l'année de sa dernière saison) ; la voie pro sans université passe par la G League.
  8: (state) => {
    const clock = state.clock as { season: string } & Record<string, unknown>;
    const waitingDraft = state.phase === 'draft';
    const previous = (season: string) => {
      const start = Number(season.slice(0, 4)) - 1;
      return `${start}-${String((start + 1) % 100).padStart(2, '0')}`;
    };
    return {
      ...state,
      meta: { ...(state.meta as object), schemaVersion: 9 },
      pro: { ...INITIAL_PRO },
      ...(waitingDraft
        ? {
            clock: {
              ...clock,
              season: previous(clock.season),
              yearIndex: 0,
              stepIndex: 0,
              turnInStep: 0,
            },
          }
        : {}),
      pending: state.pending === null ? undefined : state.pending,
    };
  },
  // 0.9 → 0.10 : la carrière NBA a son contenu ; un joueur arrivé en NBA reprend sa partie.
  9: (state) => {
    const clock = state.clock as { yearIndex: number };
    const inNba = state.phase === 'nba';
    return {
      ...state,
      meta: { ...(state.meta as object), schemaVersion: 10 },
      ...(inNba ? { clock: { ...clock, yearIndex: 0 } } : {}),
      pending: inNba && state.pending === null ? undefined : state.pending,
    };
  },
  // 0.10 → 0.11 : les sponsors deviennent de vrais contrats de marques.
  10: (state) => ({
    ...state,
    meta: { ...(state.meta as object), schemaVersion: 11 },
    sponsors: { ...INITIAL_SPONSORS, contracts: [] },
  }),
  // 2.3 → 2.4 : nouvelle création (parcours d'origine, adolescence, entourage à trois choix, rêve).
  // La carrière continue sans rêve de gosse (aucune mise).
  11: (state) => {
    const player = state.player as { identity: LegacyIdentity } & Record<string, unknown>;
    if (!player || typeof player.identity?.lifestyle !== 'string') {
      return { ...state, meta: { ...(state.meta as object), schemaVersion: 12 } };
    }
    const identity: Record<string, unknown> = { ...player.identity };
    delete identity.lifestyle;
    return {
      ...state,
      meta: { ...(state.meta as object), schemaVersion: 12 },
      player: {
        ...player,
        identity: {
          ...identity,
          ...legacyCreation(player.identity),
          entourage: legacyEntourage(player.identity.entourage),
        },
      },
    };
  },
  // 2.6 → 2.7 : personnalité (caractère des choix, discipline selon l'adolescence).
  12: (state) => {
    const identity = (state.player as { identity?: { adolescence?: string; origin?: string } })
      ?.identity;
    return {
      ...state,
      meta: { ...(state.meta as object), schemaVersion: 13 },
      personality: initialPersonality(identity?.adolescence ?? 'balanced', identity?.origin),
    };
  },
};

export function migrate(raw: RawState): RawState {
  let version = raw.meta?.schemaVersion;
  if (typeof version !== 'number') {
    throw new SaveError('Version de sauvegarde inconnue', 'invalid');
  }
  let state = raw;
  while (version < SCHEMA_VERSION) {
    const migration = MIGRATIONS[version];
    if (!migration) {
      throw new SaveError('Sauvegarde créée avec une version trop ancienne du jeu', 'obsolete');
    }
    state = migration(state);
    version++;
  }
  return state;
}
