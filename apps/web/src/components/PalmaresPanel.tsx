import { careerHonours, groupHonours, type GameState } from '@hd/engine';
import { useTranslation } from 'react-i18next';
import { useLeagueName, useTitleName } from '../hooks/useClubName';

const GROUP_TITLE = {
  title: 'honours.titles',
  award: 'honours.awards',
  selection: 'honours.selections',
};

/** Intitulé d'un honneur du palmarès, précisé par la ligue pour l'Europe (« league_title:fr.betclic »). */
export function useHonourLabel() {
  const { t } = useTranslation();
  const leagueName = useLeagueName();
  const titleName = useTitleName();
  return (id: string) => {
    const [base, league] = id.split(':');
    if (league && base === 'league_title') return titleName(league);
    if (league) return t(`honours.${base}`, { league: leagueName(league) });
    return t(`honours.${id}`, { defaultValue: '' }) || t(`awards.${id}`);
  };
}

/** Palmarès complet : titres, distinctions, sélections, puis les jalons de la carrière. */
export function PalmaresPanel({ state }: { state: GameState }) {
  const { t } = useTranslation();
  const honours = careerHonours(state);
  const all = groupHonours(honours);
  // Sélections nationales : une section à part (médailles, puis compétitions disputées).
  const groups = all.filter((g) => !g.national);
  const national = all.filter((g) => g.national);
  const milestones = honours.filter((h) => h.category === 'milestone');
  const label = useHonourLabel();
  const milestoneLabel = (id: string, detail: Record<string, string | number> = {}) =>
    id === 'drafted'
      ? t('honours.drafted', {
          round: t(detail.round === 1 ? 'pro.round1' : 'pro.round2'),
          pick:
            detail.pick === 1 ? t('honours.pickFirst') : t('honours.pick', { pick: detail.pick }),
        })
      : t(`honours.${id}`, detail);
  const years = (seasons: string[]) =>
    seasons.length > 0 ? `(${seasons.map((s) => s.slice(0, 4)).join(', ')})` : '';

  return (
    <section className="panel palmares">
      <h3 className="panel-subtitle">{t('honours.title')}</h3>
      {all.length === 0 ? (
        <p className="notice">{t('honours.none')}</p>
      ) : (
        (['title', 'award', 'selection'] as const).map((category) => {
          const list = groups.filter((g) => g.category === category);
          if (list.length === 0) return null;
          return (
            <div key={category} className="palmares-group">
              <h4>{t(GROUP_TITLE[category])}</h4>
              <ul>
                {list.map((g) => (
                  <li key={g.id}>
                    {g.count > 1 && <strong>{t('honours.count', { count: g.count })} </strong>}
                    {label(g.id)}
                    {g.seasons.length > 0 && (
                      <small className="palmares-years">{years(g.seasons)}</small>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          );
        })
      )}
      {national.length > 0 && (
        <div className="palmares-group palmares-national">
          <h4>{t('honours.national')}</h4>
          <ul>
            {national.map((g) => (
              <li key={g.id}>
                {g.count > 1 && <strong>{t('honours.count', { count: g.count })} </strong>}
                {label(g.id)}
                {g.seasons.length > 0 && (
                  <small className="palmares-years">({g.seasons.join(', ')})</small>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
      {milestones.length > 0 && (
        <div className="palmares-group">
          <h4>{t('honours.milestones')}</h4>
          <ul>
            {milestones.map((m, i) => (
              <li key={`${m.id}-${i}`}>
                {milestoneLabel(m.id, m.detail)}
                {m.season && <small className="palmares-years">({m.season})</small>}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
