import { tournamentLine, type GameState, type TournamentRecord } from '@hd/engine';
import { useTranslation } from 'react-i18next';
import { perGame } from '../lib/stats';
import { useTeamName } from '../hooks/useTeamName';
import { useNationalTeam } from '../hooks/national';

const MEDAL_ICON = { gold: '🥇', silver: '🥈', bronze: '🥉' } as const;

/** Tournoi de la sélection : rôle, médaille, match décisif mis en avant, puis chaque match. */
export function TournamentPanel({ state, record }: { state: GameState; record: TournamentRecord }) {
  const { t } = useTranslation();
  const teamName = useTeamName(state);
  const nationalTeam = useNationalTeam(state);
  const line = tournamentLine(record);
  const semiWon = record.games.find((g) => g.playoffRound === 2)?.win;
  const round = (r: number | undefined) =>
    r === undefined
      ? t('international.rounds.group')
      : r === 3
        ? t(semiWon ? 'international.rounds.final' : 'international.rounds.bronze')
        : t(`international.rounds.${r}`);

  // Match décisif : la finale (ou le match pour le bronze), sinon le dernier match disputé.
  const decisive = record.games.at(-1);

  return (
    <section className="panel week tournament">
      <p className="international-team">{nationalTeam}</p>
      <h3 className="season-summary-title">
        {t(`international.tournaments.${record.id}`)} {record.year}
      </h3>
      {record.role && <p className="notice">{t(`roles.${record.role}`)}</p>}
      <p className={`playoffs ${record.medal === 'gold' ? 'is-champion' : ''}`}>
        {record.medal
          ? `${MEDAL_ICON[record.medal]} ${t(`international.medals.${record.medal}`)}`
          : t('international.noMedal')}
      </p>
      {decisive && decisive.playoffRound !== undefined && (
        <div className={`tournament-decisive ${decisive.win ? 'is-win' : 'is-loss'}`}>
          <strong>{t('international.decisive')}</strong>
          <span>
            {t('international.decisiveLine', {
              round: round(decisive.playoffRound),
              team: teamName(decisive.opponentId),
              result: t(decisive.win ? 'international.win' : 'international.loss'),
              score: `${decisive.teamPts}-${decisive.oppPts}`,
              pts: decisive.line.pts,
            })}
          </span>
        </div>
      )}
      <ul className="games">
        {record.games.map((g, i) => (
          <li key={i}>
            <span className={`result ${g.win ? 'result-win' : 'result-loss'}`}>
              {t(g.win ? 'game.win' : 'game.loss')}
            </span>
            <span className="score">
              {g.teamPts}-{g.oppPts}
            </span>
            <span className="opponent">
              {round(g.playoffRound)} · {teamName(g.opponentId)}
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
          pts: perGame(line, 'pts'),
          reb: perGame(line, 'reb'),
          ast: perGame(line, 'ast'),
        })}
      </p>
    </section>
  );
}
