import { AWARDS, careerEpilogue, type GameState } from '@hd/engine';
import { useTranslation } from 'react-i18next';
import { AcademicsPanel } from '../components/AcademicsPanel';
import { Badge } from '../components/Badge';
import { CareerStats } from '../components/CareerStats';
import { CollegePanel } from '../components/CollegePanel';
import { ProPanel } from '../components/ProPanel';
import { brandName } from '@hd/data';
import { formatMoney } from '../money';
import { perGame } from './format';

interface EndScreenProps {
  state: GameState;
  onNewCareer: () => void;
}

/** Fin de carrière : héritage, palmarès, argent et plan B. */
export function EndScreen({ state, onNewCareer }: EndScreenProps) {
  const { t } = useTranslation();
  const epilogue = careerEpilogue(state);
  const exit = state.pro.exit;
  const { nbaTotals: line } = epilogue;
  const palmares = AWARDS.filter((a) => epilogue.awards[a] > 0);

  return (
    <section className="turn end-screen">
      <Badge
        label={t('end.title')}
        title={`${state.player.identity.firstName} ${state.player.identity.lastName}`}
      />
      {exit && (
        <p className="context-line">
          {t(exit.kind === 'retired' ? 'end.retiredAt' : 'end.overseasAt', {
            age: exit.age,
            season: exit.season,
          })}{' '}
          · {t(`end.reasons.${exit.reason}`)}
        </p>
      )}

      <section className={`panel legacy legacy-${epilogue.legacy}`}>
        <h3 className="season-summary-title">{t('end.legacyTitle')}</h3>
        <p className="legacy-name">{t(`end.legacy.${epilogue.legacy}`)}</p>
        <p className="caption">{t(`end.legacyText.${epilogue.legacy}`)}</p>
        {epilogue.nbaSeasons > 0 ? (
          <>
            <p className="notice">
              {t('end.nbaSeasons', { count: epilogue.nbaSeasons })} ·{' '}
              {t('end.careerLine', {
                pts: line.pts.toLocaleString('fr-FR'),
                reb: line.reb.toLocaleString('fr-FR'),
                ast: line.ast.toLocaleString('fr-FR'),
                games: line.games,
              })}
            </p>
            <p className="notice">
              {t('end.averages', {
                pts: perGame(line, 'pts'),
                reb: perGame(line, 'reb'),
                ast: perGame(line, 'ast'),
              })}
            </p>
          </>
        ) : (
          <p className="notice">{t('end.noNba')}</p>
        )}
        {palmares.length > 0 && (
          <ul className="awards">
            {palmares.map((a) => (
              <li key={a}>
                🏆 {epilogue.awards[a] > 1 ? `${epilogue.awards[a]}× ` : ''}
                {t(`awards.${a}`)}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="panel">
        <h3 className="season-summary-title">{t('end.planB')}</h3>
        <p className="caption">{t(`end.reconversion.${epilogue.reconversion}`)}</p>
        <ul className="changes changes-secondary">
          <li>💰 {t('end.earned', { amount: formatMoney(epilogue.earned) })}</li>
          <li>🏦 {t('end.cash', { amount: formatMoney(epilogue.cash) })}</li>
          {epilogue.degree && <li>🎓 {t('end.degree')}</li>}
          {epilogue.signatureShoe && (
            <li>👟 {t('sponsors.endSignature', { brand: brandName(epilogue.signatureShoe) })}</li>
          )}
          {epilogue.sponsors.length > 0 && (
            <li>
              🤝 {t('sponsors.endBrands', { brands: epilogue.sponsors.map(brandName).join(', ') })}
            </li>
          )}
        </ul>
      </section>

      <ProPanel state={state} />
      {state.college && <CollegePanel state={state} />}
      <AcademicsPanel state={state} />
      <CareerStats state={state} />
      <div className="actions">
        <button className="button" onClick={onNewCareer}>
          {t('end.newCareer')}
        </button>
      </div>
    </section>
  );
}
