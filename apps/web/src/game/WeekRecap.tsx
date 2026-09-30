import { sumLines, type GameRecord, type GameState } from '@hd/engine';
import { useTranslation } from 'react-i18next';
import { perGame } from './format';
import { useTeamName } from './useTeamName';

/** Récapitulatif des matchs joués pendant le tour. */
export function WeekRecap({ state, games }: { state: GameState; games: GameRecord[] }) {
  const { t } = useTranslation();
  const teamName = useTeamName(state);
  const total = sumLines(games);
  const playoffs = games.some((g) => g.playoffRound);

  return (
    <section className="panel week">
      <h3 className="panel-subtitle">{t(playoffs ? 'game.playoffsTitle' : 'game.week')}</h3>
      <ul className="games">
        {games.map((g, i) => (
          <li key={i} className={g.featured ? 'is-featured' : ''}>
            <span className={`result ${g.win ? 'result-win' : 'result-loss'}`}>
              {t(g.win ? 'game.win' : 'game.loss')}
            </span>
            <span className="score">
              {g.teamPts}-{g.oppPts}
            </span>
            <span className="opponent">
              {g.playoffRound ? `#${g.playoffRound} · ` : ''}
              {teamName(g.opponentCityId)}
              {g.featured && <em className="featured-tag">{t('game.featured')}</em>}
            </span>
            <span className="line">
              {g.line.pts} {t('stats.pts')} · {g.line.reb} {t('stats.reb')} · {g.line.ast}{' '}
              {t('stats.ast')}
            </span>
          </li>
        ))}
      </ul>
      <p className="notice">
        {t('game.weekAverage', {
          pts: perGame(total, 'pts'),
          reb: perGame(total, 'reb'),
          ast: perGame(total, 'ast'),
        })}
      </p>
    </section>
  );
}
