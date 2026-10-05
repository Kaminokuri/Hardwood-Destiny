import { isYouthTournament, tournamentLine, type GameState } from '@hd/engine';
import { useTranslation } from 'react-i18next';
import { perGame } from '../game/format';
import { useNationalTeam } from '../game/national';

const MEDAL_ICON = { gold: '🥇', silver: '🥈', bronze: '🥉' } as const;

/**
 * Carrière internationale dans le profil : chaque compétition disputée avec la sélection, chez
 * les jeunes puis en équipe A, avec le rôle, la médaille et les statistiques.
 */
export function InternationalPanel({ state }: { state: GameState }) {
  const { t } = useTranslation();
  const team = useNationalTeam(state);
  const tournaments = state.international?.tournaments ?? [];
  if (tournaments.length === 0) return null;
  const youth = tournaments.filter((r) => isYouthTournament(r.id));
  const senior = tournaments.filter((r) => !isYouthTournament(r.id));
  const medals = tournaments.filter((r) => r.medal).length;

  return (
    <section className="panel international-panel">
      <h3 className="panel-subtitle">{t('international.panelTitle')}</h3>
      <p className="international-team">{team}</p>
      <p className="notice">
        {t('international.summary', {
          youth: t('international.tournamentCount', { count: youth.length }),
          senior: t('international.tournamentCount', { count: senior.length }),
          medals,
        })}
      </p>
      {(
        [
          ['youth', youth],
          ['senior', senior],
        ] as const
      ).map(([group, list]) =>
        list.length === 0 ? null : (
          <div key={group} className="international-group">
            <h4>{t(`international.${group}`)}</h4>
            <ul>
              {list.map((r) => {
                const line = tournamentLine(r);
                return (
                  <li key={`${r.id}-${r.year}`} className={r.medal ? `medal-${r.medal}` : ''}>
                    <strong>
                      {r.medal ? `${MEDAL_ICON[r.medal]} ` : ''}
                      {t(`international.tournaments.${r.id}`)} {r.year}
                    </strong>
                    <span>
                      {r.medal
                        ? t(`international.medalShort.${r.medal}`)
                        : t('international.noMedal')}
                      {r.role ? ` · ${t(`roles.${r.role}`)}` : ''}
                    </span>
                    <small>
                      {t('international.tournamentLine', {
                        games: line.games,
                        pts: perGame(line, 'pts'),
                        reb: perGame(line, 'reb'),
                        ast: perGame(line, 'ast'),
                      })}
                    </small>
                  </li>
                );
              })}
            </ul>
          </div>
        ),
      )}
    </section>
  );
}
