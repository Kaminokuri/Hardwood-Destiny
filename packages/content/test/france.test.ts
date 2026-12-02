import {
  ContentPackSchema,
  GameStateSchema,
  acknowledgeOutcome,
  choose,
  currencyOf,
  getTurnView,
  newGame,
  prepareTurn,
  type GameState,
  type PlayerSetup,
} from '@hd/engine';
import { describe, expect, it } from 'vitest';
import { rawContent } from '../src';

const content = ContentPackSchema.parse(rawContent);

const setup: PlayerSetup = {
  nationality: 'FR',
  position: 'PG',
  origin: 'playground',
  adolescence: 'pro_hygiene',
  entourage: 'family',
  dream: 'fr_champion',
  identity: {
    firstName: 'Yanis',
    lastName: 'Traoré',
    birthPlace: { region: 'IDF', cityId: 'idf.saint-denis' },
    hand: 'right',
  },
};

const start = (seed: string, talent = 0): GameState => {
  const s = newGame({ setup, seed, gameVersion: 'test', now: '2026-10-04T00:00:00.000Z' });
  for (const id of Object.keys(s.player.attributes) as (keyof typeof s.player.attributes)[]) {
    s.player.attributes[id] = Math.min(99, s.player.attributes[id] + talent);
  }
  // La nature (2.14) se choisit au tout premier tour : on la passe pour arriver au club.
  const first = prepareTurn(s, content);
  const view = getTurnView(first, content);
  return view.kind === 'event' && view.event.id === 'nature.choice'
    ? acknowledgeOutcome(choose(first, content, 'a'))
    : first;
};

/** Joue jusqu'au carrefour des 15 ans (choix « pick » au premier tour, puis la 1re option jouable). */
function playToCrossroads(state: GameState, pick: string): GameState {
  let s = state;
  for (let turn = 0; turn < 20; turn++) {
    const view = getTurnView(s, content);
    if (view.kind !== 'event') throw new Error(`Plus d'événement au tour ${turn}`);
    if (view.event.id === 'fy.crossroads') return s;
    const option =
      view.event.id === 'fy.club_choice'
        ? view.options.find((o) => o.id === pick && o.available)!
        : view.options.find((o) => o.available)!;
    s = acknowledgeOutcome(choose(s, content, option.id));
    GameStateSchema.parse(s);
  }
  throw new Error('Carrefour jamais atteint');
}

/** Choisit au carrefour, puis joue l'été jusqu'à la saison suivante. */
function cross(state: GameState, kind: string): GameState {
  const view = getTurnView(state, content);
  if (view.kind !== 'event') throw new Error('Pas de carrefour');
  const option = view.options.find((o) => o.academyOffer?.kind === kind);
  if (!option) throw new Error(`Aucune offre ${kind}`);
  let s = acknowledgeOutcome(choose(state, content, option.id));
  expect(s.lastOutcome).toBeUndefined();
  while (s.clock.yearIndex === 0 && s.phase === 'fr_youth') {
    const next = getTurnView(s, content);
    if (next.kind !== 'event') break;
    s = acknowledgeOutcome(choose(s, content, next.options.find((o) => o.available)!.id));
  }
  return s;
}

describe('France : saison des 14 ans', () => {
  it('commence par la nature, hors du temps (2.14)', () => {
    const s = prepareTurn(
      newGame({ setup, seed: 'FR-0', gameVersion: 'test', now: '2026-10-04T00:00:00.000Z' }),
      content,
    );
    const view = getTurnView(s, content);
    expect(view.kind === 'event' && view.event.id).toBe('nature.choice');
    const after = acknowledgeOutcome(choose(s, content, 'b'));
    expect(after.personality.nature).toBe('grinder');
    expect(after.clock.stepIndex).toBe(s.clock.stepIndex);
    expect(after.clock.turnInStep).toBe(s.clock.turnInStep);
  });

  it('commence par le choix du club, puis le premier entraînement', () => {
    const s = start('FR-1');
    const view = getTurnView(s, content);
    expect(view.kind === 'event' && view.event.id).toBe('fy.club_choice');
    if (view.kind !== 'event') return;
    expect(view.options.map((o) => o.youthClub?.kind)).toEqual([
      'home_club',
      'top_club',
      'pole',
      'u15_elite',
    ]);
    expect(view.options[0]!.youthClub!.clubId).toBe('am.idf.saint-denis');
    const next = acknowledgeOutcome(choose(s, content, 'b'));
    expect(next.europe!.clubId).toBe('am.idf.paris');
    const second = getTurnView(next, content);
    expect(second.kind === 'event' && second.event.id).toBe('fy.first_training');
  });

  it('verrouille le Pôle Espoirs et l’U15 Élite pour un niveau insuffisant', () => {
    const s = start('FR-2', -15);
    const view = getTurnView(s, content);
    if (view.kind !== 'event') throw new Error();
    expect(view.options.find((o) => o.id === 'c')!.available).toBe(false);
    // Le centre de formation reste fermé… sauf offre surprise des recruteurs.
    const elite = view.options.find((o) => o.id === 'd')!;
    expect(elite.available).toBe(!!elite.youthClub?.surprise);
  });

  it('va jusqu’au carrefour des 15 ans sans jamais manquer d’événement', () => {
    for (let i = 0; i < 25; i++) {
      const s = playToCrossroads(start(`FR-RUN-${i}`), 'a');
      const view = getTurnView(s, content);
      if (view.kind !== 'event') throw new Error();
      // Toujours au moins deux voies : une proposition (ou des essais) et rester au club.
      expect(view.options.length).toBeGreaterThanOrEqual(2);
      expect(view.options.at(-1)!.academyOffer!.kind).toBe('stay');
    }
  });
});

describe('France : carrefour des 15 ans', () => {
  it('envoie un grand talent au Pôle France (INSEP), en NM1 dès la rentrée', () => {
    const s = cross(playToCrossroads(start('FR-INSEP', 14), 'd'), 'insep');
    expect(s.phase).toBe('fr_youth');
    expect(s.europe).toMatchObject({ track: 'insep', clubId: 'eu.cfbb', level: 'pro' });
  });

  it('signe une convention aspirant dans un centre de formation', () => {
    const s = cross(playToCrossroads(start('FR-ACAD', 12), 'a'), 'academy');
    expect(s.europe!.track).toBe('academy');
    expect(s.europe!.level).toBe('u18_elite');
    expect(s.europe!.contract?.kind).toBe('aspirant');
    expect(s.europe!.formationClubId).toBe(s.europe!.clubId);
  });

  it('peut partir en prep school américaine : lycée aux États-Unis, en dollars', () => {
    const s = cross(playToCrossroads(start('FR-PREP', 14), 'd'), 'prep_school');
    expect(s.phase).toBe('high_school');
    expect(s.clock.yearIndex).toBe(1);
    expect(s.school?.type).toBe('national_prep');
    expect(currencyOf(s.finances)).toBe('USD');
    expect(s.flags).toContain('moved_to_us');
    const view = getTurnView(prepareTurn(s, content), content);
    expect(view.kind).toBe('event');
  });
});

describe('France : carrières complètes', () => {
  it('va de 14 ans à la retraite sans jamais manquer d’événement, état toujours valide', () => {
    const positions = ['PG', 'SG', 'SF', 'PF', 'C'] as const;
    const endings = new Map<string, number>();
    for (let i = 0; i < 30; i++) {
      let s = newGame({
        setup: { ...setup, position: positions[i % 5]! },
        seed: `FR-FULL-${i}`,
        gameVersion: 'test',
        now: '2026-10-04T00:00:00.000Z',
      });
      s = prepareTurn(s, content);
      let turns = 0;
      for (; turns < 400; turns++) {
        const view = getTurnView(s, content);
        if (view.kind !== 'event') break;
        const options = view.options.filter((o) => o.available);
        s = acknowledgeOutcome(choose(s, content, options[(i + turns) % options.length]!.id));
      }
      GameStateSchema.parse(s);
      const ending = s.phase;
      endings.set(ending, (endings.get(ending) ?? 0) + 1);
      // Une carrière européenne se termine par la retraite ; un départ aux États-Unis suit le
      // parcours américain (qui peut finir à l'étranger).
      expect(['retired', 'overseas'], `${i} : fin en ${ending} après ${turns} tours`).toContain(
        ending,
      );
    }
    expect(endings.get('retired')).toBeGreaterThan(0);
  }, 120_000);
});
