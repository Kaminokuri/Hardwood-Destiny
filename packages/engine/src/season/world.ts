import { balance, getNationData, teams } from '@hd/data';
import { ageOn } from '../core/date';
import { Rng } from '../core/rng';
import type { GameState } from '../core/state';
import { worldOf } from '../career/europe/europe';
import { leagueRosterLevel } from '../career/europe/europeSeason';
import { overallRating } from '../player/overall';
import { drawName } from '../player/identity';
import type { Around, Race, SeasonRecord, SeasonWorld, StatLine } from './types';

/**
 * Bilan de saison enrichi (depuis la 2.8) : le reste du monde (champion, MVP de la ligue), le
 * rang du joueur dans les courses aux récompenses, et ce qui a bougé autour de lui. Tiré avec un
 * générateur à part (graine de la carrière et saison) : n'influe pas sur le reste de la partie.
 */
export function seasonStart(state: GameState): Around {
  return {
    coach: state.relations.coach,
    teammates: state.relations.teammates,
    family: state.relations.family,
    discipline: state.personality.discipline,
  };
}

const per = (line: StatLine, key: keyof StatLine) => (line.games > 0 ? line[key] / line.games : 0);

/** Rang estimé dans une course : 1 si la distinction est gagnée, sinon selon l'écart au seuil. */
function rankFor(won: boolean, score: number, threshold: number, spread: number): number {
  if (won) return 1;
  return Math.max(2, Math.round(2 + (threshold - score) / spread));
}

/** Courses aux récompenses : NBA (MVP, défenseur, rookie) et pros en Europe (MVP, défenseur, jeune). */
function races(state: GameState, summary: SeasonRecord): Race[] {
  const line = summary.totals;
  if (line.games < 10) return [];
  const awards = summary.awards ?? [];
  const overall = overallRating(state.player.attributes, state.player.position.primary);
  const winPct = summary.wins / Math.max(1, summary.wins + summary.losses);
  const impact =
    overall +
    per(line, 'pts') * 0.5 +
    (per(line, 'reb') + per(line, 'ast')) * 0.25 +
    (winPct - 0.5) * 20;
  const a = state.player.attributes;
  const defense =
    (a.perimeterD + a.interiorD + a.steal + a.block) / 4 +
    per(line, 'stl') * 3 +
    per(line, 'blk') * 3;
  const { mvp, dpoy, royPoints } = balance.awards;
  if (summary.phase === 'nba') {
    const out: Race[] = [
      { award: 'mvp', rank: rankFor(awards.includes('mvp'), impact, mvp, 1.5) },
      { award: 'dpoy', rank: rankFor(awards.includes('dpoy'), defense, dpoy, 1.5) },
    ];
    const rookie = state.career.seasons.filter((s) => s.phase === 'nba').length <= 1;
    if (rookie) {
      out.push({
        award: 'roy',
        rank: rankFor(awards.includes('roy'), per(line, 'pts'), royPoints, 1.2),
      });
    }
    return out;
  }
  if (summary.phase === 'euro_pro' && summary.league && summary.rank !== undefined) {
    const shift =
      72 +
      balance.nba.rosterOffset -
      leagueRosterLevel(state, summary.league) -
      balance.france.awardMargin;
    const out: Race[] = [
      { award: 'euro_mvp', rank: rankFor(awards.includes('euro_mvp'), impact + shift, mvp, 1.5) },
      {
        award: 'euro_dpoy',
        rank: rankFor(awards.includes('euro_dpoy'), defense + shift, dpoy, 1.5),
      },
    ];
    const date = state.clock.date ?? `${summary.season.slice(0, 4)}-05-01`;
    if (ageOn(state.player.identity.birthDate, date) <= 21) {
      out.push({
        award: 'euro_young',
        rank: rankFor(awards.includes('euro_young'), per(line, 'pts'), 12, 1.2),
      });
    }
    return out;
  }
  return [];
}

/** Équipes de la ligue de la saison (NBA, G League, ou clubs européens de la même ligue). */
function leagueTeams(state: GameState, summary: SeasonRecord): string[] {
  if (summary.phase === 'nba' || summary.phase === 'g_league') {
    const level = summary.phase === 'nba' ? 'nba' : 'g_league';
    return teams.filter((t) => t.level === level).map((t) => t.id);
  }
  if (summary.phase === 'euro_pro' && summary.league && state.world) {
    return worldOf(state).leagues[summary.league] ?? [];
  }
  return [];
}

/** Reste du monde : champion de la ligue et MVP (le joueur, ou un nom généré dans une équipe). */
function world(state: GameState, summary: SeasonRecord, rng: Rng): SeasonWorld | undefined {
  const pool = leagueTeams(state, summary).filter((id) => id !== summary.teamId);
  if (pool.length === 0) return undefined;
  const result: SeasonWorld = {};
  if (!summary.playoffs.champion) result.champion = rng.pick(pool);
  const awards = summary.awards ?? [];
  if (awards.includes('mvp') || awards.includes('euro_mvp')) {
    result.mvp = { player: true };
  } else {
    const nation = summary.phase === 'euro_pro' ? 'FR' : 'US';
    const region = rng.pick(getNationData(nation).places.regions).code;
    result.mvp = { ...drawName(nation, region, rng), teamId: rng.pick(pool) };
  }
  return result;
}

/** Complète le bilan de saison (reste du monde, courses, autour de toi). */
export function enrichSeason(state: GameState, summary: SeasonRecord): void {
  const rng = Rng.fromSeed(`${state.rng.seed}:world:${summary.season}:${summary.phase ?? ''}`);
  const raceList = races(state, summary);
  if (raceList.length > 0) summary.races = raceList;
  const w = world(state, summary, rng);
  if (w) summary.world = w;
  const start = state.season?.start;
  if (start) {
    const now = seasonStart(state);
    summary.around = {
      coach: Math.round(now.coach - start.coach) || 0,
      teammates: Math.round(now.teammates - start.teammates) || 0,
      family: Math.round(now.family - start.family) || 0,
      discipline: Math.round(now.discipline - start.discipline) || 0,
    };
  }
}
