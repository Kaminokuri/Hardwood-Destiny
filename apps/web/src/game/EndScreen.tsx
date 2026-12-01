import {
  AWARDS,
  careerEpilogue,
  careerId,
  careerScore,
  convert,
  currencyOf,
  homeCurrency,
  challengeStars,
  challengeValue,
  duelOutcome,
  profileStats,
  type GameState,
  type Profile,
} from '@hd/engine';
import { PalmaresPanel } from '../components/PalmaresPanel';
import { useTranslation } from 'react-i18next';
import { AcademicsPanel } from '../components/AcademicsPanel';
import { Badge } from '../components/Badge';
import { CareerStats } from '../components/CareerStats';
import { CollegePanel } from '../components/CollegePanel';
import { ProPanel } from '../components/ProPanel';
import { brandName } from '@hd/data';
import { formatMoney, formatNumber } from '../lib/money';
import { perGame } from '../lib/stats';
import { SharePanel } from '../share/SharePanel';

interface EndScreenProps {
  state: GameState;
  profile: Profile;
  onNewCareer: () => void;
  onBadges: () => void;
}

/** Fin de carrière : héritage, palmarès, argent et plan B. */
export function EndScreen({ state, profile, onNewCareer, onBadges }: EndScreenProps) {
  const { t } = useTranslation();
  const epilogue = careerEpilogue(state);
  const score = careerScore(state);
  const entry = profile.careers.find((c) => c.id === careerId(state));
  const { record } = profileStats(profile);
  const isRecord = entry !== undefined && entry.points >= record && profile.careers.length > 1;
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
                pts: formatNumber(line.pts),
                reb: formatNumber(line.reb),
                ast: formatNumber(line.ast),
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
                {epilogue.awards[a] > 1 ? `${epilogue.awards[a]}× ` : ''}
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
          <li>
            {' '}
            {t('end.earned', {
              amount: formatMoney(
                convert(epilogue.earned, 'USD', homeCurrency(state.player.identity.nationality)),
                homeCurrency(state.player.identity.nationality),
              ),
            })}
          </li>
          <li>
            {t('end.cash', { amount: formatMoney(epilogue.cash, currencyOf(state.finances)) })}
          </li>
          {epilogue.degree && <li>{t('end.degree')}</li>}
          {epilogue.signatureShoe && (
            <li>{t('sponsors.endSignature', { brand: brandName(epilogue.signatureShoe) })}</li>
          )}
          {epilogue.sponsors.length > 0 && (
            <li>
              {t('sponsors.endBrands', { brands: epilogue.sponsors.map(brandName).join(', ') })}
            </li>
          )}
        </ul>
      </section>

      {state.meta.challenge && (
        <section className="panel score-panel">
          <h3 className="season-summary-title">{t('modes.daily.label')}</h3>
          <p className="legacy-name">
            {t('modes.daily.result', {
              value: challengeValue(state, state.meta.challenge.objective),
              stars: '★'.repeat(
                challengeStars(
                  state.meta.challenge.objective,
                  challengeValue(state, state.meta.challenge.objective),
                ),
              ),
            })}
          </p>
          <p className="notice">{t(`modes.daily.kinds.${state.meta.challenge.objective}`)}</p>
        </section>
      )}
      {state.meta.duel && (
        <section
          className={`panel score-panel duel-result duel-${duelOutcome(score.total, state.meta.duel)}`}
        >
          <h3 className="season-summary-title">{t('duel.resultTitle')}</h3>
          <p className="legacy-name">
            {t(`duel.${duelOutcome(score.total, state.meta.duel)}`, { from: state.meta.duel.from })}
          </p>
          <p className="notice">
            {t('duel.target', { from: state.meta.duel.from, score: state.meta.duel.score })} ·{' '}
            {t('score.total', { points: score.total })}
          </p>
        </section>
      )}
      <section className="panel score-panel">
        <h3 className="season-summary-title">{t('score.title')}</h3>
        <p className="legacy-name">
          {t('score.total', { points: score.total })}
          {isRecord && <span className="score-record"> {t('score.record')}</span>}
        </p>
        <ul className="score-lines">
          {score.lines.map((l) => (
            <li key={l.id}>
              <span>
                {l.id.startsWith('dream_')
                  ? t(`score.${l.id}`, {
                      dream: t(`dreams.${state.player.identity.dream}.label`),
                    })
                  : t(`score.${l.id}`)}
              </span>
              <strong className={l.points < 0 ? 'is-danger' : undefined}>
                {l.points < 0 ? `−${-l.points}` : `+${l.points}`}
              </strong>
            </li>
          ))}
        </ul>
        {!state.meta.challenge && entry && entry.newBadges.length > 0 && (
          <>
            <h4>{t('badges.newBadges')}</h4>
            <ul className="awards">
              {entry.newBadges.map((b) => (
                <li key={b}>{t(`badges.list.${b}.name`)}</li>
              ))}
            </ul>
          </>
        )}
      </section>

      {profile.lastQuests?.careerId === careerId(state) &&
        profile.lastQuests.completed.length > 0 && (
          <section className="panel">
            <h3 className="season-summary-title">{t('quests.completedTitle')}</h3>
            <ul className="awards">
              {profile.lastQuests.completed.map((q) => (
                <li key={q.id}>
                  {t(`quests.list.${q.id}`, { goal: '' })} · +{q.tokens} {t('quests.tokens')}
                </li>
              ))}
            </ul>
          </section>
        )}
      <SharePanel state={state} />
      <PalmaresPanel state={state} />
      <ProPanel state={state} />
      {state.college && <CollegePanel state={state} />}
      <AcademicsPanel state={state} />
      <CareerStats state={state} />
      <div className="actions actions-row">
        <button className="button button-ghost" onClick={onBadges}>
          {t('home.badges')}
        </button>
        <button className="button" onClick={onNewCareer}>
          {state.meta.challenge || state.meta.duel ? t('modes.menu') : t('end.newCareer')}
        </button>
      </div>
    </section>
  );
}
