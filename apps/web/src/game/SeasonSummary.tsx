import type { SeasonRecord } from '@hd/engine';
import { useTranslation } from 'react-i18next';
import { teamDisplayName } from '@hd/data';
import { pct, perGame } from './format';
import { useCollegeName } from './useCollegeName';

/** Bilan de fin de saison, façon « FIN DE SAISON FRESHMAN » de la vidéo de référence. */
export function SeasonSummary({ summary }: { summary: SeasonRecord }) {
  const { t } = useTranslation();
  const collegeName = useCollegeName();
  const line = summary.totals;
  const { playoffs } = summary;
  const cells: [string, string][] = [
    [t('stats.pts'), perGame(line, 'pts')],
    [t('stats.reb'), perGame(line, 'reb')],
    [t('stats.ast'), perGame(line, 'ast')],
    [t('stats.stl'), perGame(line, 'stl')],
    [t('stats.blk'), perGame(line, 'blk')],
    [t('stats.fgPct'), pct(line.fgm, line.fga)],
    [t('stats.tpPct'), pct(line.tpm, line.tpa)],
    [t('stats.ftPct'), pct(line.ftm, line.fta)],
  ];

  return (
    <section className="panel season-summary">
      <h3 className="season-summary-title">
        {t('season.summaryTitle', { year: t(`schoolYears.${summary.schoolYear}`) })}
      </h3>
      <p className="notice">
        {summary.phase === 'ncaa'
          ? collegeName(summary.teamId)
          : (summary.phase === 'nba' || summary.phase === 'g_league') && summary.teamId
            ? teamDisplayName(summary.teamId)
            : t(`levels.${summary.level}`)}{' '}
        · {summary.redshirt ? t('ncaa.redshirt') : t(`roles.${summary.role}`)} ·{' '}
        {t('season.record', { wins: summary.wins, losses: summary.losses })}
      </p>
      <dl className="stat-grid">
        {cells.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      {summary.objective && (
        <p className={`notice ${summary.objective.met ? 'notice-highlight' : 'notice-error'}`}>
          🎯{' '}
          {t(`objectives.${summary.objective.kind}`, {
            target: String(summary.objective.target).replace('.', ','),
          })}{' '}
          · {t(summary.objective.met ? 'objectives.met' : 'objectives.missed')}
        </p>
      )}
      {summary.awards && summary.awards.length > 0 && (
        <ul className="awards">
          {summary.awards.map((award) => (
            <li key={award}>🏆 {t(`awards.${award}`)}</li>
          ))}
        </ul>
      )}
      {summary.phase === 'nba' ? (
        <>
          <p className={`playoffs ${playoffs.champion ? 'is-champion' : ''}`}>
            {playoffs.champion
              ? t('nba.champion')
              : playoffs.qualified
                ? t('nba.eliminated', { round: t(`nba.rounds.${playoffs.roundReached}`) })
                : t('nba.missed')}
          </p>
          {summary.playoffTotals && summary.playoffTotals.games > 0 && (
            <p className="notice">
              {t('nba.playoffLine', {
                pts: perGame(summary.playoffTotals, 'pts'),
                reb: perGame(summary.playoffTotals, 'reb'),
                ast: perGame(summary.playoffTotals, 'ast'),
                games: summary.playoffTotals.games,
              })}
            </p>
          )}
        </>
      ) : summary.phase === 'ncaa' ? (
        <p className={`playoffs ${playoffs.champion ? 'is-champion' : ''}`}>
          {summary.conferenceChampion && `${t('ncaa.conferenceChampion')} · `}
          {playoffs.champion
            ? t('ncaa.champion')
            : playoffs.qualified
              ? t('ncaa.tournamentReached', { round: t(`ncaa.rounds.${playoffs.roundReached}`) })
              : t('ncaa.tournamentMissed')}
        </p>
      ) : (
        <p className={`playoffs ${playoffs.champion ? 'is-champion' : ''}`}>
          {playoffs.champion
            ? t(summary.phase === 'g_league' ? 'season.gLeagueChampion' : 'season.champion')
            : playoffs.qualified
              ? t('season.playoffsRound', { round: playoffs.roundReached })
              : t('season.playoffsMissed')}
        </p>
      )}
    </section>
  );
}
