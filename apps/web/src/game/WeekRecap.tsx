import { sumLines, type GameRecord, type GameState } from '@hd/engine';
import { useTranslation } from 'react-i18next';
import { perGame } from '../lib/stats';
import { useTeamName } from '../hooks/useTeamName';
import { TeamLogo } from '../components/TeamLogo';

/** Récapitulatif des matchs joués pendant le tour. */
export function WeekRecap({ state, games }: { state: GameState; games: GameRecord[] }) {
  const { t } = useTranslation();
  const teamName = useTeamName(state);
  const total = sumLines(games);
  const playoffs = games.some((g) => g.playoffRound || g.conferenceTournament);
  const college = state.phase === 'ncaa';
  const roundLabel = (g: GameRecord) =>
    g.conferenceTournament
      ? `${t('ncaa.conferenceTournament')} · `
      : g.playoffRound
        ? college
          ? `${t(`ncaa.rounds.${g.playoffRound}`)} · `
          : `#${g.playoffRound} · `
        : '';

  const wins = games.filter((g) => g.win).length;
  const row = (g: GameRecord, i: number) => (
    <li key={i} className={g.featured ? 'is-featured' : ''}>
      <span className={`result ${g.win ? 'result-win' : 'result-loss'}`}>
        {t(g.win ? 'game.win' : 'game.loss')}
      </span>
      <span className="score">
        {g.teamPts}-{g.oppPts}
      </span>
      <span className="opponent">
        {roundLabel(g)}
        <TeamLogo id={g.opponentId} label={teamName(g.opponentId)} size="sm" />{' '}
        {teamName(g.opponentId)}
        {g.featured && <em className="featured-tag">{t('game.featured')}</em>}
      </span>
      <span className="line">
        {g.line.pts} {t('stats.pts')} · {g.line.reb} {t('stats.reb')} · {g.line.ast}{' '}
        {t('stats.ast')}
      </span>
    </li>
  );

  // Depuis la 2.6, un choix fait jouer plusieurs semaines : le bilan d'abord, le détail sur demande.
  return (
    <section className="panel week">
      <h3 className="panel-subtitle">{t(playoffs ? 'game.playoffsTitle' : 'game.week')}</h3>
      <dl className="week-tiles">
        <div>
          <dd>{games.length}</dd>
          <dt>{t('game.tiles.games')}</dt>
        </div>
        <div>
          <dd>
            {wins}-{games.length - wins}
          </dd>
          <dt>{t('game.tiles.record')}</dt>
        </div>
        <div>
          <dd>{perGame(total, 'pts')}</dd>
          <dt>{t('game.tiles.pts')}</dt>
        </div>
        <div>
          <dd>{perGame(total, 'reb')}</dd>
          <dt>{t('game.tiles.reb')}</dt>
        </div>
        <div>
          <dd>{perGame(total, 'ast')}</dd>
          <dt>{t('game.tiles.ast')}</dt>
        </div>
      </dl>
      {games.some((g) => g.featured) && (
        <ul className="games">{games.flatMap((g, i) => (g.featured ? [row(g, i)] : []))}</ul>
      )}
      <details className="week-details">
        <summary>{t('game.allGames', { count: games.length })}</summary>
        <ul className="games">{games.map(row)}</ul>
      </details>
    </section>
  );
}
