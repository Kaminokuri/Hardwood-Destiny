import { balance } from '@hd/data';
import { ncaaEligible, ncaaInterest, type GameState } from '@hd/engine';
import { useTranslation } from 'react-i18next';
import { useCollegeName } from '../hooks/useCollegeName';
import { TeamLogo } from './TeamLogo';

/**
 * Suivi du recrutement américain pour un jeune joueur européen : les universités qui le suivent,
 * nommées quand leur intérêt est connu, « ? » quand il n'est que pressenti.
 */
export function NcaaPanel({ state }: { state: GameState }) {
  const { t } = useTranslation();
  const collegeName = useCollegeName();
  if (!ncaaEligible(state)) return null;
  const interest = ncaaInterest(state);
  return (
    <section className="panel academics ncaa-panel">
      <h3 className="panel-subtitle">{t('ncaaInterest.title')}</h3>
      {interest.length === 0 ? (
        <p className="notice">{t('ncaaInterest.none', { level: balance.france.ncaaOverall })}</p>
      ) : (
        <ul className="ncaa-interest">
          {interest.map((c, i) => (
            <li key={i} className="logo-inline">
              <TeamLogo
                {...(c.known ? { id: c.teamId } : {})}
                label={c.known ? collegeName(c.teamId) : '?'}
                size="md"
              />
              <span>
                <strong>{c.known ? collegeName(c.teamId) : t('ncaaInterest.unknown')}</strong>
                <br />
                <small>
                  {t(c.known ? 'ncaaInterest.knownDetail' : 'ncaaInterest.rumoredDetail')}
                </small>
              </span>
            </li>
          ))}
        </ul>
      )}
      <p className="notice">{t('ncaaInterest.hint')}</p>
    </section>
  );
}
