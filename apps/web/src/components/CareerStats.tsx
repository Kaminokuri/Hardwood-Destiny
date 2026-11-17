import { teamDisplayName } from '@hd/data';
import {
  EMPTY_LINE,
  addLines,
  sumLines,
  tournamentLine,
  type GameState,
  type School,
  type SeasonRecord,
  type StatLine,
} from '@hd/engine';
import { Fragment } from 'react';
import { useTranslation } from 'react-i18next';
import { pct, perGame } from '../lib/stats';
import { useCollegeName } from '../hooks/useCollegeName';
import { useSchoolName } from '../hooks/useSchoolName';
import { TeamLogo } from './TeamLogo';
import { useClubName, useLeagueName } from '../hooks/useClubName';
import { useNationalTeam } from '../hooks/national';

/** Phase de la ligne : celle de la saison, ou les sélections nationales (en fin de tableau). */
type Phase = NonNullable<SeasonRecord['phase']> | 'international';

interface Row {
  key: string;
  season: string;
  team: string;
  /** Identifiant de l'équipe (logo). */
  teamId?: string;
  phase: Phase;
  level: string;
  line: StatLine;
  playoffs?: StatLine;
  /** Coupe d'Europe : nom de la compétition et statistiques. */
  cup?: { name: string; line: StatLine };
  awards?: string[];
}

const COLUMNS = ['games', 'pts', 'reb', 'ast', 'stl', 'blk', 'fgPct', 'tpPct', 'ftPct'] as const;

function Cells({ line }: { line: StatLine }) {
  return (
    <>
      <td>{line.games}</td>
      <td>{perGame(line, 'pts')}</td>
      <td>{perGame(line, 'reb')}</td>
      <td>{perGame(line, 'ast')}</td>
      <td>{perGame(line, 'stl')}</td>
      <td>{perGame(line, 'blk')}</td>
      <td>{pct(line.fgm, line.fga)}</td>
      <td>{pct(line.tpm, line.tpa)}</td>
      <td>{pct(line.ftm, line.fta)}</td>
    </>
  );
}

/** Tableau de carrière façon Wikipédia : saison, équipe, niveau, statistiques, totaux par niveau. */
export function CareerStats({ state }: { state: GameState }) {
  const { t } = useTranslation();
  const collegeName = useCollegeName();
  const schoolName = useSchoolName(state);
  const clubName = useClubName();
  const leagueName = useLeagueName();
  const nationalTeam = useNationalTeam(state);
  const teamOf = (
    phase: Phase,
    teamId: string | undefined,
    level: string,
    school: Pick<School, 'id' | 'kind' | 'cityId'> | undefined = state.school,
  ) =>
    phase === 'fr_youth' || phase === 'euro_pro'
      ? clubName(teamId)
      : phase === 'ncaa'
        ? collegeName(teamId)
        : (phase === 'g_league' || phase === 'nba') && teamId
          ? teamDisplayName(teamId)
          : phase === 'high_school'
            ? school
              ? schoolName(school)
              : t(`levels.${level}`)
            : t(`levels.${level}`);
  const rows: Row[] = state.career.seasons.map((s, i) => {
    const phase = s.phase ?? 'high_school';
    return {
      key: `${s.season}-${i}`,
      season: s.season,
      team: teamOf(phase, s.teamId, s.level, s.school ?? state.school),
      ...(s.teamId ? { teamId: s.teamId } : {}),
      phase,
      level:
        phase === 'high_school'
          ? `${t('careerTable.levels.high_school')} · ${t(`levels.${s.level}`)}`
          : s.league
            ? leagueName(s.league)
            : t(`careerTable.levels.${phase}`),
      line: s.totals,
      ...(s.playoffTotals && s.playoffTotals.games > 0 ? { playoffs: s.playoffTotals } : {}),
      ...(s.cup?.line && s.cup.line.games > 0
        ? { cup: { name: leagueName(s.cup.id), line: s.cup.line } }
        : {}),
      ...(s.awards?.length ? { awards: s.awards } : {}),
    };
  });
  // Une saison terminée (playoffs joués) figure déjà dans les saisons passées.
  if (state.season && !state.season.playoffs && state.season.games.length > 0) {
    const phase =
      (['ncaa', 'g_league', 'nba', 'fr_youth', 'euro_pro'] as const).find(
        (p) => p === state.phase,
      ) ?? 'high_school';
    rows.push({
      key: 'current',
      season: `${state.clock.season} *`,
      team: teamOf(
        phase,
        phase === 'ncaa'
          ? state.college?.teamId
          : phase === 'g_league'
            ? state.pro.gLeagueTeamId
            : phase === 'fr_youth' || phase === 'euro_pro'
              ? state.europe?.clubId
              : state.pro.contract?.teamId,
        state.season.level,
      ),
      phase,
      level: state.season.league
        ? leagueName(state.season.league)
        : t(`careerTable.levels.${phase}`),
      line: sumLines(state.season.games),
    });
  }
  // Sélections nationales : une ligne par compétition, regroupées en fin de tableau.
  for (const r of state.international?.tournaments ?? []) {
    rows.push({
      key: `intl-${r.id}-${r.year}`,
      season: String(r.year),
      team: nationalTeam,
      phase: 'international',
      level: `${t(`international.tournaments.${r.id}`)}${r.medal ? ` · ${t(`international.medalShort.${r.medal}`)}` : ''}`,
      line: tournamentLine(r),
    });
  }
  const phases = [...new Set(rows.map((r) => r.phase))];

  return (
    <section className="panel career-stats">
      <h3 className="panel-subtitle">{t('careerTable.tableTitle')}</h3>
      {rows.length === 0 ? (
        <p className="notice">{t('season.noSeason')}</p>
      ) : (
        <>
          <p className="table-hint">{t('careerTable.swipeHint')}</p>
          <div className="table-scroll">
            <table className="wiki-table">
              <thead>
                <tr>
                  <th>{t('careerTable.season')}</th>
                  <th>{t('careerTable.team')}</th>
                  <th>{t('careerTable.level')}</th>
                  {COLUMNS.map((k) => (
                    <th key={k}>{t(`stats.${k}`)}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {phases.map((phase) => {
                  const list = rows.filter((r) => r.phase === phase);
                  const total = list.reduce((sum, r) => addLines(sum, r.line), { ...EMPTY_LINE });
                  return (
                    <Fragment key={phase}>
                      {list.map((r) => (
                        <Fragment key={r.key}>
                          <tr>
                            <th>{r.season}</th>
                            <td className="wiki-team">
                              <span className="logo-inline">
                                {r.teamId && <TeamLogo id={r.teamId} label={r.team} size="sm" />}
                                {r.team}
                              </span>
                              {r.awards && (
                                <small className="season-awards">
                                  {r.awards.map((a) => t(`awards.${a}`)).join(' · ')}
                                </small>
                              )}
                            </td>
                            <td>{r.level}</td>
                            <Cells line={r.line} />
                          </tr>
                          {r.playoffs && (
                            <tr className="wiki-playoffs">
                              <th />
                              <td colSpan={2}>{t('careerTable.playoffs')}</td>
                              <Cells line={r.playoffs} />
                            </tr>
                          )}
                          {r.cup && (
                            <tr className="wiki-playoffs">
                              <th />
                              <td colSpan={2}>{r.cup.name}</td>
                              <Cells line={r.cup.line} />
                            </tr>
                          )}
                        </Fragment>
                      ))}
                      {list.length > 1 && (
                        <tr className="wiki-total">
                          <th colSpan={3}>
                            {t('careerTable.total')} · {t(`careerTable.levels.${phase}`)}
                          </th>
                          <Cells line={total} />
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}
