import { describe, expect, it } from 'vitest';
import { Rng, careerHonours, earnedBadges, newGame, type GameState } from '../src';
import {
  declineNationalTeam,
  nationalTeamInvite,
  openNationalTeamInvite,
  playTournament,
} from '../src/career/international';
import { gameOptions } from './fixtures';

function prospect(stars: number, phase: GameState['phase'] = 'high_school'): GameState {
  const s = newGame({ ...gameOptions, seed: `INTL-${stars}-${phase}` });
  s.recruiting.stars = stars;
  s.phase = phase;
  return s;
}

describe('sélections nationales', () => {
  it('convoque les meilleurs jeunes, selon leur âge et les années de compétition', () => {
    const star = prospect(5);
    const year16 = Number(star.player.identity.birthDate.slice(0, 4)) + 16;
    const even = year16 % 2 === 0 ? year16 : year16 + 1;
    expect(nationalTeamInvite(star, even)).toBe('u17_world_cup');
    expect(nationalTeamInvite(prospect(2), even)).toBeUndefined();
    expect(nationalTeamInvite(star, even + 4)).toBeUndefined(); // trop vieux pour les U17
  });

  it('réserve la Coupe du monde FIBA et les Jeux olympiques aux stars NBA', () => {
    const s = prospect(3, 'nba');
    for (const id of Object.keys(s.player.attributes) as (keyof typeof s.player.attributes)[]) {
      s.player.attributes[id] = 92;
    }
    const year = Number(s.player.identity.birthDate.slice(0, 4)) + 26;
    const olympic = year + ((4 - (year % 4)) % 4);
    expect(nationalTeamInvite(s, olympic)).toBe('olympics');
    expect(nationalTeamInvite(prospect(3, 'nba'), olympic)).toBeUndefined();
  });

  it('joue un tournoi complet et enregistre la médaille au palmarès', () => {
    const s = prospect(5);
    const year = Number(s.player.identity.birthDate.slice(0, 4)) + 16;
    openNationalTeamInvite(s, year % 2 === 0 ? year : year + 1);
    expect(s.flags).toContain('intl_invite');
    const record = playTournament(s, Rng.fromSeed('tournoi'), 3)!;
    expect(record.games.length).toBeGreaterThanOrEqual(3);
    expect(record.games.length).toBeLessThanOrEqual(6);
    expect(s.flags).not.toContain('intl_invite');
    expect(s.international!.tournaments).toHaveLength(1);
    expect(earnedBadges(s)).toContain('youth_team_usa');
    expect(careerHonours(s).some((h) => h.id.startsWith('u17_world_cup'))).toBe(true);
  });

  it('peut décliner la convocation', () => {
    const s = prospect(5);
    const year = Number(s.player.identity.birthDate.slice(0, 4)) + 16;
    openNationalTeamInvite(s, year % 2 === 0 ? year : year + 1);
    declineNationalTeam(s);
    expect(s.international!.invite).toBeUndefined();
    expect(s.flags.some((f) => f.startsWith('intl_'))).toBe(false);
  });
});
