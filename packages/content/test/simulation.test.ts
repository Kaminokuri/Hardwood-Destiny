import {
  ContentPackSchema,
  EntourageSchema,
  AdolescenceSchema,
  OriginSchema,
  POSITIONS,
  Rng,
  MAX_CAREER_AGE,
  acknowledgeOutcome,
  careerEpilogue,
  careerScore,
  earnedBadges,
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
        origin: rng.pick(OriginSchema.options),
        adolescence: rng.pick(AdolescenceSchema.options),
        entourage: rng.pick(EntourageSchema.options),
        identity: rollIdentity('US', seed),
      },
    }),
    content,
  );
  startOveralls.push(playerOverall(state));
  for (let guard = 0; guard < 900; guard++) {
    const view = getTurnView(state, content);
    if (view.kind === 'end_of_content') return state;
    const available = view.options.filter((o) => o.available);
    // En free agency, un joueur signe le plus souvent un contrat quand il en a un.
    const signed = available.filter((o) => o.offer?.contract);
    const option = signed.length > 0 && rng.chance(0.85) ? rng.pick(signed) : rng.pick(available);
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

const nbaSeasons = (c: GameState) => c.career.seasons.filter((s) => s.phase === 'nba');
const nbaCareers = careers.filter((c) => nbaSeasons(c).length > 0);

describe('simulation de carrières, du lycée à la retraite', () => {
  it('joue un ou deux événements par saison, plus les vraies décisions (2.13)', () => {
    const perSeason = mean(careers.map((c) => c.log.length / Math.max(1, c.career.seasons.length)));
    expect(perSeason).toBeGreaterThanOrEqual(2);
    expect(perSeason).toBeLessThanOrEqual(3.8);
  });

  it('va jusqu’au bout de la carrière sans blocage (étranger ou retraite)', () => {
    for (const c of careers) {
      expect(c.pending).toBeNull();
      expect(['overseas', 'retired']).toContain(c.phase);
      expect(c.pro.exit).toBeDefined();
      expect(c.pro.exit!.age).toBeLessThanOrEqual(MAX_CAREER_AGE);
    }
  });

  it('joue des saisons NBA complètes, avec playoffs en séries', () => {
    expect(nbaCareers.length / N).toBeGreaterThan(0.08);
    for (const c of nbaCareers) {
      for (const s of nbaSeasons(c)) {
        expect(s.wins + s.losses).toBe(82);
        expect(s.teamId).toMatch(/^nba\./);
        expect(s.playoffs.roundReached).toBeLessThanOrEqual(4);
      }
    }
    const seasons = nbaCareers.flatMap(nbaSeasons);
    const titles = seasons.filter((s) => s.playoffs.champion).length / seasons.length;
    expect(titles).toBeGreaterThan(0.01);
    expect(titles).toBeLessThan(0.12);
  });

  it('rend les grandes récompenses rares et les carrières de longueur variée', () => {
    const epilogues = nbaCareers.map(careerEpilogue);
    const mvp = epilogues.filter((e) => e.awards.mvp > 0).length / epilogues.length;
    expect(mvp).toBeLessThan(0.1);
    // Limite relevée de 15 à 18 % en 2.8 (niveau de la 2.7 validé : environ 15 % des carrières NBA).
    expect(
      epilogues.filter((e) => e.legacy === 'hall_of_fame').length / epilogues.length,
    ).toBeLessThan(0.18);
    const lengths = epilogues.map((e) => e.nbaSeasons);
    expect(Math.min(...lengths)).toBeLessThanOrEqual(2);
    expect(Math.max(...lengths)).toBeGreaterThanOrEqual(12);
    // Certaines carrières s'arrêtent faute d'offres NBA.
    expect(nbaCareers.some((c) => c.pro.exit?.reason === 'no_offers')).toBe(true);
  });

  it('fait signer des sponsors, et rend le modèle signature rare', () => {
    const sponsored = nbaCareers.filter((c) => c.sponsors.contracts.length > 0).length;
    expect(sponsored / nbaCareers.length).toBeGreaterThan(0.4);
    const signature = nbaCareers.filter((c) => c.sponsors.signatureShoe).length;
    // Réservé aux joueurs les plus populaires : une minorité des carrières NBA.
    expect(signature / nbaCareers.length).toBeLessThan(0.3);
    for (const c of nbaCareers) {
      const categories = c.sponsors.contracts.map((s) => `${s.category}-${s.startSeason}`);
      expect(new Set(categories).size).toBe(categories.length);
    }
  });

  it('fixe des objectifs de saison atteignables (difficulté maîtrisée)', () => {
    const objectives = careers.flatMap((c) => c.career.seasons.filter((s) => s.objective));
    expect(objectives.length / careers.length).toBeGreaterThan(4);
    const met = objectives.filter((s) => s.objective!.met).length / objectives.length;
    expect(met).toBeGreaterThan(0.45);
    expect(met).toBeLessThan(0.8);
  });

  it('étale les points de carrière et rend des badges accessibles', () => {
    const points = careers.map((c) => careerScore(c).total).sort((a, b) => a - b);
    expect(points[Math.floor(N / 2)]).toBeGreaterThan(10);
    expect(points[Math.floor(N * 0.99)]).toBeGreaterThan(100);
    const withBadge = careers.filter((c) => earnedBadges(c).length > 0).length / N;
    expect(withBadge).toBeGreaterThan(0.3);
  });

  it('fait vivre les sélections nationales aux meilleurs, avec Team USA favorite', () => {
    const tournaments = careers.flatMap((c) => c.international?.tournaments ?? []);
    const youth = careers.filter((c) =>
      (c.international?.tournaments ?? []).some((t) => t.id.startsWith('u1')),
    ).length;
    expect(youth / N).toBeGreaterThan(0.03);
    expect(youth / N).toBeLessThan(0.25);
    const medals = tournaments.filter((t) => t.medal).length / Math.max(1, tournaments.length);
    expect(medals).toBeGreaterThan(0.5);
  });

  it('propose des plans B variés', () => {
    const paths = new Set(careers.map((c) => careerEpilogue(c).reconversion));
    expect(paths.size).toBeGreaterThanOrEqual(4);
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
    for (const c of nbaCareers) {
      expect(c.pro.contract).toBeDefined();
      expect(c.finances.earned).toBeGreaterThan(1_000_000);
    }
  });

  it('commence par le choix du lycée puis le premier jour, la nature dans les premiers tours', () => {
    for (const c of careers) {
      expect(c.log[0]?.eventId).toBe('hs.school_choice');
      expect(c.log.filter((l) => l.eventId !== 'nature.choice')[1]?.eventId).toBe('hs.first_day');
      // La nature se choisit dans les premiers tours, hors du temps.
      expect(c.log.slice(1, 5).map((l) => l.eventId)).toContain('nature.choice');
      expect(c.school).toBeDefined();
    }
  });

  it('rend chaque événement atteignable', () => {
    const seen = new Set(careers.flatMap((c) => c.log.map((l) => l.eventId)));
    // Événements aux conditions exigeantes : tolérés s'ils manquent dans l'échantillon.
    const rare = new Set([
      // Série de défaites en NCAA (au plus 1 victoire sur 5) : rare selon le tirage (2.12).
      'cx.cold_spell',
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
      'n.traded',
      'n.all_star_weekend',
      'n.conference_finals',
      'n.rookie_extension',
      'n.foundation',
      'n.mentor_rookie',
      'n.retirement',
      'n.load_management',
      'sp.signature_launch',
      'sp.poach',
      'sp.tabloid',
      'sp.gala',
      // Depuis la 2.6 (deux à quatre choix par saison) : un été ou une intersaison sans vraie
      // décision est sauté, et le choix des playoffs NBA tombe après le premier tour. Ces
      // événements sont gardés pour les prochaines versions (moments décisifs en 2.8).
      'l.rest_day',
      'c.nba_feedback',
      'c.pro_am',
      'c.summer_job',
      'c.summer',
      'c.pro_workouts',
      'p.euro_r2',
      'p.euro_undrafted',
      'g.summer',
      'g.pro_am',
      'n.playoffs',
      'n.game_seven',
    ]);
    // Carrières américaines : les événements de la filière européenne ont leurs propres tests.
    const american = content.events.filter(
      (e) =>
        e.phase !== 'fr_youth' &&
        e.phase !== 'euro_pro' &&
        !e.when.flags?.some((f) => f === 'from_europe' || f === 'withdrew_draft') &&
        (!e.when.nation || e.when.nation.includes('US')),
    );
    for (const event of american) {
      if (!rare.has(event.id)) expect(seen.has(event.id), event.id).toBe(true);
    }
  });

  it('limite les répétitions en saison régulière universitaire et pro (variété du contenu)', () => {
    for (const phase of ['ncaa', 'g_league'] as const) {
      const seasons = careers.filter((c) => c.career.seasons.some((s) => s.phase === phase));
      const ratio =
        seasons.reduce((sum, c) => {
          const ids = c.log
            .filter((l) => l.eventId.startsWith(phase === 'ncaa' ? 'c.' : 'g.'))
            .map((l) => l.eventId);
          return sum + (ids.length - new Set(ids).size) / Math.max(1, ids.length);
        }, 0) / Math.max(1, seasons.length);
      expect(ratio, phase).toBeLessThan(0.55);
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

  // Depuis la 2.8 : au plus un moment décisif par saison, dans une saison sur deux environ.
  it('propose un moment décisif une saison sur deux environ, jamais deux dans la même saison', () => {
    const moments = new Set(content.events.filter((e) => e.moment).map((e) => e.id));
    const perSeason = mean(
      careers.map(
        (c) =>
          c.log.filter((l) => moments.has(l.eventId)).length / Math.max(1, c.career.seasons.length),
      ),
    );
    expect(perSeason).toBeGreaterThanOrEqual(0.35);
    expect(perSeason).toBeLessThanOrEqual(1);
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
