import {
  ContentPackSchema,
  EntourageSchema,
  LifestyleSchema,
  POSITIONS,
  Rng,
  acknowledgeOutcome,
  choose,
  draftProjection,
  draftScore,
  exactAgeOn,
  getTurnView,
  newGame,
  playerOverall,
  prepareTurn,
  rollIdentity,
  type GameState,
} from '@hd/engine';
import { describe, expect, it } from 'vitest';
import { rawContent } from '../src';

const content = ContentPackSchema.parse(rawContent);
const N = 1200;
/** Note générale de départ de chaque carrière simulée. */
const startOveralls: number[] = [];

/** Joue une carrière jusqu'à la fin du contenu, en choisissant des options disponibles au hasard. */
function simulate(seed: string): GameState {
  const rng = Rng.fromSeed(`sim:${seed}`);
  let state = prepareTurn(
    newGame({
      seed,
      gameVersion: 'sim',
      now: '2026-09-30T00:00:00.000Z',
      setup: {
        nationality: 'US',
        position: rng.pick(POSITIONS),
        background: rng.pick(['modest', 'middle', 'wealthy'] as const),
        lifestyle: rng.pick(LifestyleSchema.options),
        entourage: rng.pick(EntourageSchema.options),
        identity: rollIdentity('US', seed),
      },
    }),
    content,
  );
  startOveralls.push(playerOverall(state));
  for (let guard = 0; guard < 600; guard++) {
    const view = getTurnView(state, content);
    if (view.kind === 'end_of_content') return state;
    const option = rng.pick(view.options.filter((o) => o.available));
    state = acknowledgeOutcome(choose(state, content, option.id));
  }
  throw new Error('La carrière ne se termine pas');
}

const careers = Array.from({ length: N }, (_, i) => simulate(`S${i}`));
const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
const share = (pred: (c: GameState) => boolean) => careers.filter(pred).length / N;
const hsSeasons = (c: GameState) =>
  c.career.seasons.filter((s) => (s.phase ?? 'high_school') === 'high_school');
const ncaaSeasons = (c: GameState) => c.career.seasons.filter((s) => s.phase === 'ncaa');
const ppgOf = (s: GameState['career']['seasons'][number]) =>
  s.totals.pts / Math.max(1, s.totals.games);

describe('simulation de carrières, du lycée à la draft', () => {
  it('va jusqu’au bout du contenu sans blocage (NBA, étranger ou retraite)', () => {
    for (const c of careers) {
      expect(c.pending).toBeNull();
      expect(['nba', 'overseas', 'retired']).toContain(c.phase);
    }
  });

  it('fait vivre la draft à tous ceux qui s’y présentent, avec des issues variées', () => {
    const drafted = careers.filter((c) => c.pro.draft);
    const round1 = drafted.filter((c) => c.pro.draft!.round === 1).length / N;
    expect(round1).toBeGreaterThan(0.01);
    expect(round1).toBeLessThan(0.2);
    expect(careers.filter((c) => c.pro.undrafted).length / N).toBeGreaterThan(0.3);
    for (const c of drafted) {
      expect(c.pro.draft!.pick).toBeGreaterThanOrEqual(1);
      expect(c.pro.draft!.pick).toBeLessThanOrEqual(60);
      expect(c.pro.draft!.teamId).toMatch(/^nba\./);
    }
  });

  it('donne un contrat cohérent à ceux qui atteignent la NBA', () => {
    for (const c of careers.filter((c) => c.phase === 'nba')) {
      expect(c.pro.contract).toBeDefined();
      if (c.pro.draft?.round === 1) expect(c.pro.contract!.kind).toBe('rookie_scale');
    }
  });

  it('commence par le choix du lycée puis le premier jour', () => {
    for (const c of careers) {
      expect(c.log[0]?.eventId).toBe('hs.school_choice');
      expect(c.log[1]?.eventId).toBe('hs.first_day');
      expect(c.school).toBeDefined();
    }
  });

  it('rend chaque événement atteignable', () => {
    const seen = new Set(careers.flatMap((c) => c.log.map((l) => l.eventId)));
    // Événements aux conditions exigeantes : tolérés s'ils manquent dans l'échantillon.
    const rare = new Set([
      'y.mcdonalds',
      'a.no_pass_no_play',
      'a.cheating',
      'm.bench_chance',
      'c.academic_trouble',
      'c.agent',
      'c.juco_transfer',
      'y.postgrad_arrival',
      'g.callup',
      'g.playoffs',
      'g.missed',
      'g.last_shot',
      'g.summer',
      'p.rookie_contract',
    ]);
    for (const event of content.events) {
      if (!rare.has(event.id)) expect(seen.has(event.id), event.id).toBe(true);
    }
  });

  it('offre des parcours variés et ne rejoue jamais un événement unique', () => {
    const sequences = new Set(careers.map((c) => c.log.map((l) => l.eventId).join('>')));
    expect(sequences.size / N).toBeGreaterThan(0.95);
    const once = new Set(content.events.filter((e) => e.once).map((e) => e.id));
    for (const c of careers) {
      const ids = c.log.map((l) => l.eventId).filter((id) => once.has(id));
      expect(new Set(ids).size).toBe(ids.length);
    }
  });

  it('garde la varsity freshman rare mais accessible', () => {
    const varsity = share((c) => hsSeasons(c)[0]?.level === 'varsity');
    expect(varsity).toBeGreaterThan(0.1);
    expect(varsity).toBeLessThan(0.55);
  });

  it('joue quatre saisons de lycée (cinq avec la prep school), avec une production qui grandit', () => {
    for (const c of careers) {
      const years = hsSeasons(c).map((s) => s.schoolYear);
      expect(years.slice(0, 4)).toEqual(['freshman', 'sophomore', 'junior', 'senior']);
      expect(years.length === 4 || years[4] === 'postgrad').toBe(true);
      for (const season of hsSeasons(c)) expect(season.wins + season.losses).toBe(25);
    }
    const ppg = (year: number) => mean(careers.map((c) => ppgOf(hsSeasons(c)[year]!)));
    expect(ppg(0)).toBeGreaterThan(2);
    expect(ppg(3)).toBeGreaterThan(ppg(0));
  });

  it('propose 1 à 3 moments décisifs par saison en moyenne', () => {
    const perSeason = mean(
      careers.map(
        (c) =>
          c.log.filter(
            (l) =>
              l.eventId.startsWith('m.') ||
              /^c\.(last_shot|defensive_stop|rivalry|march|conf_tourney)$/.test(l.eventId),
          ).length / Math.max(1, c.career.seasons.length),
      ),
    );
    expect(perSeason).toBeGreaterThanOrEqual(1);
    expect(perSeason).toBeLessThanOrEqual(3.5);
  });

  it('fait progresser le joueur au fil des années', () => {
    const gain = mean(careers.map((c, i) => playerOverall(c) - startOveralls[i]!));
    expect(gain).toBeGreaterThan(10);
    expect(gain).toBeLessThan(40);
  });

  it('termine le lycée avec une éligibilité NCAA et un engagement', () => {
    for (const c of careers) {
      expect(c.academics.eligibility).toBeDefined();
      expect(c.academics.yearGpas.length).toBeGreaterThanOrEqual(4);
    }
    const qualifiers = share((c) => c.academics.eligibility === 'qualifier');
    expect(qualifiers).toBeGreaterThan(0.5);
    expect(qualifiers).toBeLessThan(0.97);
  });

  it('rend les 5 étoiles rares et les offres cohérentes avec les étoiles', () => {
    expect(share((c) => c.recruiting.stars === 5)).toBeLessThan(0.08);
    const powerRate = (stars: number) => {
      const group = careers.filter((c) => c.recruiting.stars === stars);
      return group.length
        ? group.filter((c) => c.recruiting.offers.some((o) => o.tier === 'power')).length /
            group.length
        : 0;
    };
    expect(powerRate(4)).toBeGreaterThan(powerRate(2));
  });

  it('envoie les joueurs engagés à l’université et y joue des saisons complètes', () => {
    const collegians = careers.filter((c) => c.college);
    expect(collegians.length / N).toBeGreaterThan(0.6);
    for (const c of collegians) {
      for (const s of ncaaSeasons(c)) expect(s.wins + s.losses).toBe(30);
      expect(ncaaSeasons(c).length).toBeLessThanOrEqual(5);
    }
  });

  it('réoriente vers la JUCO les non-qualifiés', () => {
    for (const c of careers.filter(
      (c) => c.college && c.academics.eligibility === 'nonqualifier',
    )) {
      expect(
        c.ncaa.jucoYears > 0 || c.college?.tier === 'juco' || c.flags.includes('juco_transfer'),
      ).toBe(true);
    }
  });

  it('rend la loterie de la draft rare', () => {
    const projections = careers.map((c) =>
      draftProjection(
        draftScore(c, exactAgeOn(c.player.identity.birthDate, c.clock.date ?? '2031-06-01')),
      ),
    );
    const rate = (p: string) => projections.filter((x) => x === p).length / N;
    expect(rate('lottery')).toBeLessThan(0.1);
    expect(rate('undrafted')).toBeGreaterThan(0.3);
  });
});
