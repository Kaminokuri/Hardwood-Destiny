import { sumLines, type GameState, type SeasonRecord } from '@hd/engine';
import { useTranslation } from 'react-i18next';
import { pct, perGame } from '../game/format';

/** Tableau des saisons (terminées + en cours) dans le profil. */
export function CareerStats({ state }: { state: GameState }) {
  const { t } = useTranslation();
  const rows: { key: string; label: string; record: Pick<SeasonRecord, 'totals' | 'level'> }[] =
    state.career.seasons.map((s) => ({
      key: s.season,
      label: `${s.season} · ${t(`schoolYears.${s.schoolYear}`)}`,
      record: s,
    }));
  // Une saison terminée (playoffs joués) figure déjà dans les saisons passées.
  if (state.season && !state.season.playoffs && state.season.games.length > 0) {
    rows.push({
      key: 'current',
      label: t('season.current'),
      record: { totals: sumLines(state.season.games), level: state.season.level },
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
              {rows.map(({ key, label, record: { totals: l, level } }) => (
                <tr key={key}>
                  <th>
                    {label} <small>{t(`levels.${level}`)}</small>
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
