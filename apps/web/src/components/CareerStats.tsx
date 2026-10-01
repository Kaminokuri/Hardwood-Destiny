import { sumLines, type GameState, type SeasonRecord } from '@hd/engine';
import { useTranslation } from 'react-i18next';
import { pct, perGame } from '../game/format';
import { useCollegeName } from '../game/useCollegeName';
import { teamDisplayName } from '@hd/data';

/** Tableau des saisons (terminées + en cours) dans le profil. */
export function CareerStats({ state }: { state: GameState }) {
  const { t } = useTranslation();
  const collegeName = useCollegeName();
  const rows: {
    key: string;
    label: string;
    team: string;
    awards?: string[];
    record: Pick<SeasonRecord, 'totals'>;
  }[] =
    state.career.seasons.map((s, i) => ({
      key: `${s.season}-${i}`,
      label: `${s.season} · ${t(`schoolYears.${s.schoolYear}`)}`,
      team:
        s.phase === 'ncaa'
          ? collegeName(s.teamId)
          : (s.phase === 'g_league' || s.phase === 'nba') && s.teamId
            ? teamDisplayName(s.teamId)
            : t(`levels.${s.level}`),
      awards: s.awards ?? [],
      record: s,
    }));
  // Une saison terminée (playoffs joués) figure déjà dans les saisons passées.
  if (state.season && !state.season.playoffs && state.season.games.length > 0) {
    rows.push({
      key: 'current',
      label: t('season.current'),
      team:
        state.phase === 'ncaa'
          ? collegeName(state.college?.teamId)
          : state.phase === 'nba' && state.pro.contract
            ? teamDisplayName(state.pro.contract.teamId)
            : t(`levels.${state.season.level}`),
      record: { totals: sumLines(state.season.games) },
    });
  }

  return (
    <section className="panel career-stats">
      <h3 className="panel-subtitle">{t('season.careerTitle')}</h3>
      {rows.length === 0 ? (
        <p className="notice">{t('season.noSeason')}</p>
      ) : (
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th />
                {(
                  ['games', 'pts', 'reb', 'ast', 'stl', 'blk', 'fgPct', 'tpPct', 'ftPct'] as const
                ).map((k) => (
                  <th key={k}>{t(`stats.${k}`)}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map(({ key, label, team, awards, record: { totals: l } }) => (
                <tr key={key}>
                  <th>
                    {label} <small>{team}</small>
                    {awards && awards.length > 0 && (
                      <small className="season-awards">
                        {awards.map((a) => t(`awards.${a}`)).join(' · ')}
                      </small>
                    )}
                  </th>
                  <td>{l.games}</td>
                  <td>{perGame(l, 'pts')}</td>
                  <td>{perGame(l, 'reb')}</td>
                  <td>{perGame(l, 'ast')}</td>
                  <td>{perGame(l, 'stl')}</td>
                  <td>{perGame(l, 'blk')}</td>
                  <td>{pct(l.fgm, l.fga)}</td>
                  <td>{pct(l.tpm, l.tpa)}</td>
                  <td>{pct(l.ftm, l.fta)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
