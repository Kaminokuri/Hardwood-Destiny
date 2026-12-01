import type { Currency, SeasonRecord } from '@hd/engine';
import { useTranslation } from 'react-i18next';
import { names, teamDisplayName } from '@hd/data';
import { useClubName, useLeagueName, useTitleName } from '../hooks/useClubName';
import { TeamLogo } from '../components/TeamLogo';
import { pct, perGame } from '../lib/stats';
import { useCollegeName } from '../hooks/useCollegeName';
import { formatMoney } from '../lib/money';

/**
 * Bilan de fin de saison (2.6) : une carte encadrée selon la saison (or : titre ou objectif
 * atteint ; rouge : objectif manqué), quatre grandes cases de statistiques, l'équipe et
 * l'objectif, puis les compétitions et le détail des statistiques à déplier.
 */
export function SeasonSummary({
  summary,
  currency,
}: {
  summary: SeasonRecord;
  currency?: Currency;
}) {
  const { t } = useTranslation();
  const collegeName = useCollegeName();
  const clubName = useClubName();
  const leagueName = useLeagueName();
  const titleName = useTitleName();
  const european = summary.phase === 'fr_youth' || summary.phase === 'euro_pro';
  const line = summary.totals;
  const { playoffs } = summary;
  const tiles: [string, string][] = [
    [t('season.tiles.games'), String(line.games)],
    [t('season.tiles.pts'), perGame(line, 'pts')],
    [t('season.tiles.reb'), perGame(line, 'reb')],
    [t('season.tiles.ast'), perGame(line, 'ast')],
  ];
  const cells: [string, string][] = [
    [t('stats.stl'), perGame(line, 'stl')],
    [t('stats.blk'), perGame(line, 'blk')],
    [t('stats.fgPct'), pct(line.fgm, line.fga)],
    [t('stats.tpPct'), pct(line.tpm, line.tpa)],
    [t('stats.ftPct'), pct(line.ftm, line.fta)],
  ];

  const frame =
    playoffs.champion || summary.objective?.met
      ? 'is-success'
      : summary.objective && !summary.objective.met
        ? 'is-failure'
        : 'is-neutral';

  return (
    <section className={`season-card ${frame}`}>
      <h3 className="season-summary-title">
        {t('season.summaryTitle', {
          year: european ? leagueName(summary.league) : t(`schoolYears.${summary.schoolYear}`),
        })}
      </h3>
      <p className="notice logo-inline">
        {summary.teamId && <TeamLogo id={summary.teamId} size="sm" />}
        {european
          ? `${clubName(summary.teamId)} · ${leagueName(summary.league)}`
          : summary.phase === 'ncaa'
            ? collegeName(summary.teamId)
            : (summary.phase === 'nba' || summary.phase === 'g_league') && summary.teamId
              ? teamDisplayName(summary.teamId)
              : t(`levels.${summary.level}`)}{' '}
        · {summary.redshirt ? t('ncaa.redshirt') : t(`roles.${summary.role}`)} ·{' '}
        {t('season.record', { wins: summary.wins, losses: summary.losses })}
      </p>
      <dl className="season-tiles">
        {tiles.map(([label, value]) => (
          <div key={label}>
            <dd>{value}</dd>
            <dt>{label}</dt>
          </div>
        ))}
      </dl>
      {summary.objective && (
        <p className={`notice ${summary.objective.met ? 'notice-highlight' : 'notice-error'}`}>
          {' '}
          {t(`objectives.${summary.objective.kind}`, {
            target: String(summary.objective.target).replace('.', ','),
          })}{' '}
          · {t(summary.objective.met ? 'objectives.met' : 'objectives.missed')}
        </p>
      )}
      {summary.awards && summary.awards.length > 0 && (
        <ul className="awards">
          {summary.awards.map((award) => (
            <li key={award}>{t(`awards.${award}`)}</li>
          ))}
        </ul>
      )}
      {summary.value !== undefined && (
        <p className="season-value">
          <span>{t('season.value')}</span>
          <strong>{formatMoney(summary.value, currency)}</strong>
        </p>
      )}
      <details className="season-details" open>
        <summary>{t('season.competitions')}</summary>
        {european && summary.rank !== undefined ? (
          <>
            <p className="notice">{t('euroSeason.rank', { rank: summary.rank })}</p>
            <p className={`playoffs ${playoffs.champion ? 'is-champion' : ''}`}>
              {playoffs.champion
                ? t('titles.won', { title: titleName(summary.league) })
                : playoffs.qualified
                  ? t('euroSeason.eliminated', {
                      round: t(`euroSeason.rounds.${playoffs.roundReached}`),
                    })
                  : t('euroSeason.missed')}
            </p>
            {summary.cup && (
              <p className={`notice ${summary.cup.round === 'champion' ? 'notice-highlight' : ''}`}>
                {t('euroSeason.cupLine', {
                  cup: names.leagues[summary.cup.id]?.name ?? summary.cup.id,
                  result: t(`euroSeason.cup.${summary.cup.round}`),
                })}
                {summary.cup.line && summary.cup.line.games > 0 && (
                  <>
                    <br />
                    {t('euroSeason.cupStats', {
                      pts: perGame(summary.cup.line, 'pts'),
                      reb: perGame(summary.cup.line, 'reb'),
                      ast: perGame(summary.cup.line, 'ast'),
                      games: summary.cup.line.games,
                    })}
                  </>
                )}
              </p>
            )}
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
        ) : summary.phase === 'nba' ? (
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
              ? european
                ? t('titles.won', { title: titleName(summary.league) })
                : t(summary.phase === 'g_league' ? 'season.gLeagueChampion' : 'season.champion')
              : playoffs.qualified
                ? t('season.playoffsRound', { round: playoffs.roundReached })
                : t('season.playoffsMissed')}
          </p>
        )}
      </details>
      <details className="season-details">
        <summary>{t('season.allStats')}</summary>
        <dl className="stat-grid">
          {cells.map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      </details>
    </section>
  );
}
