import { describe, expect, it } from 'vitest';
import {
  ContentPackSchema,
  acknowledgeOutcome,
  choose,
  getTurnView,
  newGame,
  prepareTurn,
  type GameState,
} from '../../src';
import { gameOptions } from '../fixtures';

const filler = (id: string, phase: string, extra: Record<string, unknown> = {}) => ({
  id,
  phase,
  scene: { location: 'hs_gym' },
  options: [
    { id: 'a', effects: [] },
    { id: 'b', effects: [{ setFlag: 'declared_draft' }] },
  ],
  ...extra,
});

const content = ContentPackSchema.parse({
  calendar: [
    {
      phase: 'high_school',
      years: ['freshman', 'sophomore', 'junior', 'senior', 'postgrad'],
      season: [{ stage: 'preseason', turns: 1, from: '08-20', to: '11-25' }],
    },
    {
      phase: 'ncaa',
      years: ['freshman', 'sophomore', 'junior', 'senior', 'graduate'],
      season: [
        { stage: 'regular_season', turns: 1, from: '11-05', to: '03-05', games: 3 },
        { stage: 'postseason', turns: 1, from: '03-10', to: '04-08' },
        { stage: 'offseason', turns: 1, from: '04-15', to: '05-30' },
      ],
    },
  ],
  events: [
    filler('x.hs', 'high_school'),
    filler('x.ncaa', 'ncaa'),
    {
      ...filler('x.portal', 'ncaa'),
      when: { stage: ['offseason'], collegeTier: ['power', 'mid_major', 'low_major'] },
      weight: 100000,
      dynamic: 'transfer_portal',
      options: ['a', 'b', 'c', 'd'].map((id) => ({ id, effects: [] })),
    },
  ],
});

const play = (s: GameState, id = 'a') => acknowledgeOutcome(choose(s, content, id));

/** Joue le lycée (4 tours) avec un engagement et une éligibilité imposés. */
function graduate(patch: (s: GameState) => void): GameState {
  let state = prepareTurn(newGame(gameOptions), content);
  patch(state);
  for (let i = 0; i < 4; i++) state = play(state);
  return state;
}

describe('du lycée à l’université', () => {
  it('rejoint l’université de son engagement, qualifié', () => {
    const s = graduate((st) => {
      st.recruiting.committed = 'power';
      st.recruiting.committedTeam = 'ncaa.duke';
      st.academics.eligibility = 'qualifier';
    });
    expect(s.phase).toBe('ncaa');
    expect(s.college?.teamId).toBe('ncaa.duke');
    expect(s.clock.yearIndex).toBe(0);
    expect(s.flags).not.toContain('redshirt_year');
  });

  it('impose une année de redshirt académique', () => {
    const s = graduate((st) => {
      st.recruiting.committed = 'mid_major';
      st.academics.eligibility = 'redshirt';
    });
    expect(s.college?.tier).toBe('mid_major');
    expect(s.flags).toContain('redshirt_year');
    // L'année sans match ne compte pas comme une saison jouée.
    let t = s;
    for (let i = 0; i < 3; i++) t = play(t);
    expect(t.ncaa.seasonsPlayed).toBe(0);
    expect(t.ncaa.yearsEnrolled).toBe(1);
  });

  it('envoie un non-qualifié en JUCO, puis le transfère après deux ans', () => {
    let s = graduate((st) => {
      st.recruiting.committed = 'power';
      st.academics.eligibility = 'nonqualifier';
    });
    expect(s.college?.tier).toBe('juco');
    for (let i = 0; i < 6; i++) s = play(s);
    expect(s.ncaa.jucoYears).toBe(2);
    expect(s.college?.tier).not.toBe('juco');
    expect(s.flags).toContain('juco_transfer');
  });

  it('fait une année de prep school, puis repart en recrutement', () => {
    const s = graduate((st) => {
      st.recruiting.committed = 'prep_year';
    });
    expect(s.phase).toBe('high_school');
    expect(s.clock.yearIndex).toBe(4);
    expect(s.school?.type).toBe('national_prep');
    expect(s.recruiting.committed).toBeUndefined();
  });

  it('part en G League sans université', () => {
    const s = graduate((st) => {
      st.recruiting.committed = 'no_college';
    });
    expect(s.phase).toBe('g_league');
    expect(s.pro.contract?.kind).toBe('g_league');
    expect(s.pro.gLeagueTeamId).toMatch(/^gl\./);
    expect(getTurnView(s, content).kind).toBe('end_of_content');
  });
});

describe('carrière universitaire', () => {
  const freshman = () =>
    graduate((st) => {
      st.recruiting.committed = 'power';
      st.recruiting.committedTeam = 'ncaa.kansas';
      st.academics.eligibility = 'qualifier';
    });

  it('joue une saison de 30… ici 3 matchs, puis le tournoi de conférence', () => {
    const afterRegular = play(freshman());
    expect(
      afterRegular.season?.games.filter((g) => !g.conferenceTournament && !g.playoffRound),
    ).toHaveLength(3);
    const post = choose(afterRegular, content, 'a').lastOutcome!;
    expect(post.games?.some((g) => g.conferenceTournament)).toBe(true);
    expect(post.seasonSummary?.phase).toBe('ncaa');
    expect(post.seasonSummary?.teamId).toBe('ncaa.kansas');
  });

  it('propose le transfer portal à l’intersaison et change d’université', () => {
    let s = play(play(freshman()));
    const view = getTurnView(s, content);
    if (view.kind !== 'event') throw new Error();
    expect(view.event.dynamic).toBe('transfer_portal');
    const move = view.options.find((o) => o.transfer);
    if (move) {
      s = play(s, move.id);
      expect(s.college?.teamId).toBe(move.transfer!.teamId);
      expect(s.relations.coach).toBe(0);
    }
  });

  it('part à la draft après s’être déclaré', () => {
    let s = play(freshman(), 'b'); // se déclare pendant la saison
    for (let i = 0; i < 2; i++) s = play(s, 'a');
    expect(s.phase).toBe('draft');
    expect(s.ncaa.declared).toBe(true);
  });

  it('part à la draft après quatre saisons jouées', () => {
    let s = freshman();
    for (let i = 0; i < 12; i++) {
      if (s.phase !== 'ncaa') break;
      const view = getTurnView(s, content);
      if (view.kind !== 'event') break;
      s = play(s, 'a');
    }
    expect(s.phase).toBe('draft');
    expect(s.ncaa.seasonsPlayed).toBe(4);
    expect(s.flags).toContain('eligibility_exhausted');
  });
});
