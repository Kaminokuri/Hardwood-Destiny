import { describe, expect, it } from 'vitest';
import { getTeam, names, teamDisplayName, teams } from '../src';

const nba = teams.filter((t) => t.level === 'nba');

describe('équipes NBA', () => {
  it('compte 30 équipes, 15 par conférence, 5 par division', () => {
    expect(nba).toHaveLength(30);
    const byConference = Map.groupBy(nba, (t) => t.conferenceId);
    expect([...byConference.values()].map((g) => g.length)).toEqual([15, 15]);
    const byDivision = Map.groupBy(nba, (t) => t.divisionId);
    expect(byDivision.size).toBe(6);
    for (const group of byDivision.values()) expect(group).toHaveLength(5);
  });

  it('a des identifiants uniques', () => {
    expect(new Set(nba.map((t) => t.id)).size).toBe(nba.length);
  });

  it('a un nom pour chaque équipe, conférence et division dans le pack', () => {
    for (const team of nba) {
      expect(names.teams[team.id], team.id).toBeDefined();
      expect(names.conferences[team.conferenceId!], team.id).toBeDefined();
      expect(names.divisions[team.divisionId!], team.id).toBeDefined();
    }
  });

  it('n’a pas de nom orphelin dans le pack', () => {
    for (const id of Object.keys(names.teams)) expect(() => getTeam(id)).not.toThrow();
  });

  it('affiche le nom complet', () => {
    expect(teamDisplayName('nba.bos')).toBe('Boston Celtics');
    expect(teamDisplayName('nba.por')).toBe('Portland Trail Blazers');
  });
});

describe('équipes G League', () => {
  const gl = teams.filter((t) => t.level === 'g_league');
  it('compte 31 équipes, toutes nommées, affiliées à des équipes NBA distinctes', () => {
    expect(gl).toHaveLength(31);
    for (const team of gl) expect(names.teams[team.id], team.id).toBeDefined();
    const affiliates = gl.flatMap((t) => (t.affiliateId ? [t.affiliateId] : []));
    expect(new Set(affiliates).size).toBe(affiliates.length);
    expect(affiliates).toHaveLength(30);
    for (const id of affiliates) expect(getTeam(id).level).toBe('nba');
  });
});
