import { describe, expect, it } from 'vitest';
import { Rng, careerHonours, earnedBadges, newGame, type GameState } from '../../src';
import {
  declineNationalTeam,
  nationalTeamInvite,
  openNationalTeamInvite,
  playTournament,
} from '../../src/career/international';
import { frGameOptions, gameOptions } from '../fixtures';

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

describe('équipe de France', () => {
  const french = (overall: number, phase: GameState['phase'] = 'fr_youth') => {
    const s = newGame({ ...frGameOptions, seed: `FRA-${overall}-${phase}` });
    s.phase = phase;
    for (const id of Object.keys(s.player.attributes) as (keyof typeof s.player.attributes)[]) {
      s.player.attributes[id] = overall;
    }
    return s;
  };
  const birthYear = (s: GameState) => Number(s.player.identity.birthDate.slice(0, 4));

  it('convoque les meilleurs jeunes à l’EuroBasket de leur catégorie', () => {
    const s = french(70);
    const year = birthYear(s) + 18;
    const odd = year % 2 === 1 ? year : year + 1;
    expect(['u19_world_cup', 'u18_eurobasket', 'u20_eurobasket']).toContain(
      nationalTeamInvite(s, odd),
    );
    expect(nationalTeamInvite(french(40), odd)).toBeUndefined();
  });

  it('appelle l’élite en équipe A, en Europe comme en NBA, pour l’EuroBasket, la Coupe du monde et les JO', () => {
    const s = french(95, 'euro_pro');
    const year = birthYear(s) + 27;
    const seniors = [0, 1, 2, 3]
      .map((k) => nationalTeamInvite(s, year + k))
      .filter((id) => id && !id.startsWith('u'));
    expect(new Set(seniors)).toEqual(new Set(['eurobasket', 'world_cup', 'olympics']));
    expect(nationalTeamInvite(french(60, 'euro_pro'), year)).toBeUndefined();
  });

  it('joue contre les sélections européennes à l’EuroBasket', () => {
    const s = french(95, 'euro_pro');
    const year = 2029;
    s.player.identity.birthDate = `${year - 27}-03-01`;
    openNationalTeamInvite(s, year);
    expect(s.international?.invite?.id).toBe('eurobasket');
    const record = playTournament(s, Rng.fromSeed('euro'), 3)!;
    for (const game of record.games) {
      expect(['nat.US', 'nat.AU', 'nat.CA', 'nat.AR', 'nat.NG', 'nat.FR']).not.toContain(
        game.opponentId,
      );
    }
  });
});
