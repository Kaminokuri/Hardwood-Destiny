import {
  NEGATIVE_TRAITS,
  currencyOf,
  type Change,
  type GameEvent,
  type GameState,
  type Outcome,
} from '@hd/engine';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { cardEmoji } from '../lib/emoji';
import { brandName, teamDisplayName } from '@hd/data';
import { formatMoney, formatMoneyDelta } from '../lib/money';
import { DraftResultLine } from './DraftResultLine';
import { useGrade } from '../hooks/grade';
import { useLedgerLabel } from '../hooks/ledger';
import { useQuietFocus } from '../hooks/useQuietFocus';
import { useSchoolName } from '../hooks/useSchoolName';
import { useCollegeName } from '../hooks/useCollegeName';
import { SeasonSummary } from './SeasonSummary';
import { WeekRecap } from './WeekRecap';
import { TournamentPanel } from './TournamentPanel';
import { useEventText } from '../hooks/useEventText';
import { useClubName } from '../hooks/useClubName';
import { TitleCelebration, useCelebration } from './TitleCelebration';

interface OutcomeViewProps {
  state: GameState;
  outcome: Outcome;
  event: GameEvent;
  onContinue: () => void;
}

/** Une hausse de fatigue est une mauvaise nouvelle : le code couleur en tient compte. */
function isGood(change: Change): boolean {
  return change.kind === 'status' && change.id === 'fatigue' ? change.delta < 0 : change.delta > 0;
}

export function OutcomeView({ state, outcome, event, onContinue }: OutcomeViewProps) {
  const { t } = useTranslation();
  const text = useEventText(state);
  const celebration = useCelebration(outcome);
  const [celebrating, setCelebrating] = useState(celebration.titles.length > 0);
  // Refonte des cartes (2.14) : le bilan de saison est une carte à part, après le résultat.
  const [page, setPage] = useState<'result' | 'season'>('result');
  const next = () => {
    if (page === 'result' && outcome.seasonSummary) setPage('season');
    else onContinue();
  };
  const schoolName = useSchoolName(state);
  const grade = useGrade(state);
  const ledgerLabel = useLedgerLabel(state);
  const continueRef = useQuietFocus<HTMLButtonElement>();
  const collegeName = useCollegeName();
  const clubName = useClubName();
  const base = `${event.id}.options.${outcome.optionId}`;
  // Filière française : un texte par voie choisie (club, INSEP, centre, prep school, essais…).
  const formationLabel = outcome.formation
    ? outcome.school && outcome.formation === 'prep_school'
      ? schoolName(outcome.school)
      : outcome.club
        ? clubName(outcome.club)
        : outcome.formation === 'nba' && outcome.club
          ? clubName(outcome.club)
          : outcome.formation === 'ncaa'
            ? t('formation.euro.ncaaGeneric')
            : t('formation.offers.trials')
    : '';
  // Négociation avec les marques : réussie (surenchère) ou échouée (les marques se retirent).
  const negotiated = event.dynamic === 'sponsor_offer' && outcome.success !== null;
  const resultKey = negotiated
    ? `${event.id}.${outcome.success ? 'resultNegotiated' : 'resultNoDeal'}`
    : outcome.formation
      ? `${event.id}.results.${outcome.formation}`
      : event.dynamic
        ? `${event.id}.result`
        : outcome.success === null
          ? `${base}.result`
          : `${base}.${outcome.success ? 'success' : 'failure'}`;
  // Engagement : une université précise (« ncaa.… ») ou un niveau / une voie de repli.
  const commitmentLabel = outcome.commitment
    ? outcome.commitment.startsWith('ncaa.')
      ? collegeName(outcome.commitment)
      : t(`tiers.${outcome.commitment}`)
    : '';
  const transferLabel =
    event.dynamic === 'transfer_portal'
      ? outcome.college
        ? collegeName(outcome.college.teamId)
        : t('colleges.stay', { college: collegeName(state.college?.teamId) })
      : '';
  const freeAgencyLabel =
    event.dynamic === 'free_agency'
      ? outcome.contract
        ? teamDisplayName(outcome.contract.teamId)
        : t(`pro.exits.${state.flags.includes('retire') ? 'retire' : 'overseas'}`)
      : '';
  const sponsorLabel =
    event.dynamic === 'sponsor_offer'
      ? outcome.sponsor?.signed
        ? brandName(outcome.sponsor.signed.brandId)
        : t('sponsors.noDeal')
      : '';
  // Moment décisif : le match qu'il a décidé (premier match marqué de la semaine).
  const momentGame = outcome.moment ? outcome.games?.find((g) => g.featured) : undefined;
  const styleLabel = outcome.playStyle
    ? t(`personality.styles.${outcome.playStyle}.name`)
    : outcome.nature
      ? t(`natures.${outcome.nature}.target`)
      : '';
  const natureName = outcome.nature ? t(`natures.${outcome.nature}.name`) : '';
  const resultParams = {
    school: outcome.school ? schoolName(outcome.school) : '',
    target:
      formationLabel ||
      commitmentLabel ||
      transferLabel ||
      freeAgencyLabel ||
      sponsorLabel ||
      styleLabel,
  };
  const chosenLabel = negotiated
    ? t('sponsors.negotiate')
    : event.dynamic
      ? formationLabel
        ? formationLabel
        : outcome.school
          ? schoolName(outcome.school)
          : commitmentLabel ||
            transferLabel ||
            freeAgencyLabel ||
            sponsorLabel ||
            natureName ||
            styleLabel
      : text(`${base}.label`);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Enter' || e.repeat) return;
      // Entrée referme d'abord la célébration, puis passe au tour suivant.
      if (celebrating) setCelebrating(false);
      else next();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const label = (c: Change) =>
    c.kind === 'attribute'
      ? t(`attributes.${c.id}`)
      : c.kind === 'status'
        ? c.id === 'fatigue'
          ? t('card.form')
          : t(`status.${c.id}`)
        : t(`relations.${c.id}`);
  // La fatigue s'affiche en forme (sens inverse) : « -7 Forme » plutôt que « Fatigue +7 ».
  const shown = (c: Change) => (c.kind === 'status' && c.id === 'fatigue' ? -c.delta : c.delta);
  const signed = (n: number) => (n > 0 ? `+${n}` : `${n}`);
  // Ce qui a décidé d'un test : l'attribut le plus important du test de l'option choisie.
  const check = event.options.find((o) => o.id === outcome.optionId)?.check;
  const decisive =
    outcome.success !== null && check
      ? Object.entries(check.attributes).sort((a, b) => (b[1] ?? 0) - (a[1] ?? 0))[0]?.[0]
      : undefined;
  const money = outcome.money && outcome.money.delta !== 0 ? outcome.money.delta : 0;
  // Pas de « Réussite » ni d'« Échec » affichés (2.14) : le cadre prend la couleur du bilan des
  // effets (doré s'il est bon, rouge s'il est mauvais, sarcelle s'il est partagé).
  const momentWin = outcome.moment ? outcome.games?.find((g) => g.featured)?.win : undefined;
  const balance =
    outcome.changes.reduce((sum, c) => sum + (isGood(c) ? 1 : -1), 0) +
    Math.sign(money) +
    (momentWin === undefined ? 0 : momentWin ? 2 : -2);
  const verdict = balance > 0 ? 'is-success' : balance < 0 ? 'is-failure' : 'is-neutral';

  if (page === 'season' && outcome.seasonSummary) {
    return (
      <section className="turn result-card season-page">
        <SeasonSummary
          summary={outcome.seasonSummary}
          currency={currencyOf(state.finances)}
          traits={(state.personality.traits ?? [])
            .filter((tr) => tr.season === outcome.seasonSummary!.season)
            .map((tr) => tr.id)}
        />
        {outcome.overall && outcome.overall.after !== outcome.overall.before && (
          <p className="progression">
            <strong>{t('game.progression')}</strong>
            <span className="overall-up">
              {t('game.overall', {
                before: outcome.overall.before,
                after: outcome.overall.after,
              })}
            </span>
          </p>
        )}
        <div className="actions">
          <button className="button" onClick={next} autoFocus>
            {t('game.continue')}
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className={`turn result-card ${verdict}`}>
      {celebrating && (
        <TitleCelebration
          state={state}
          titles={celebration.titles}
          honours={celebration.honours}
          teamId={celebration.teamId}
          onClose={() => setCelebrating(false)}
        />
      )}
      <header className="turn-header">
        <span className="turn-emoji" aria-hidden="true">
          {cardEmoji(event)}
        </span>
        {text(`${event.id}.title`)} · {chosenLabel}
      </header>
      <p className="turn-text">{text(resultKey, resultParams)}</p>
      {outcome.moment && momentGame && (
        <p className={`moment-final ${momentGame.win ? 'is-win' : 'is-loss'}`}>
          {t('moment.final', { team: momentGame.teamPts, opponent: momentGame.oppPts })}
        </p>
      )}
      {outcome.spirit ? (
        <p className={`spirit-line is-${outcome.spirit.stance}`}>
          {t(`spirits.${outcome.spirit.stance}`, { spirit: t(`spirits.${outcome.spirit.word}`) })}
        </p>
      ) : (
        decisive && (
          <p className={`spirit-line ${outcome.success ? 'is-with' : 'is-against'}`}>
            {t(outcome.success ? 'game.weighedWith' : 'game.weighedAgainst', {
              what: t(`attributes.${decisive}`),
            })}
          </p>
        )
      )}
      <ul className="result-pills">
        {outcome.changes.map((c) => (
          <li key={`${c.kind}-${c.id}`} className={isGood(c) ? 'pill-good' : 'pill-bad'}>
            {signed(shown(c))} {label(c)}
          </li>
        ))}
        {outcome.discipline && (
          <li
            className={
              outcome.discipline.after > outcome.discipline.before ? 'pill-good' : 'pill-bad'
            }
          >
            {signed(outcome.discipline.after - outcome.discipline.before)}{' '}
            {t('personality.values.discipline')}
          </li>
        )}
        {money !== 0 && (
          <li className="pill-money">{formatMoneyDelta(money, currencyOf(state.finances))}</li>
        )}
      </ul>
      {outcome.draft && (
        <section className="panel draft-result">
          <h3 className="season-summary-title">{t('pro.draftNightTitle')}</h3>
          <p className="draft-result-line">
            <DraftResultLine draft={outcome.draft} />
          </p>
        </section>
      )}
      {outcome.traits?.map((trait) => (
        <p
          key={trait}
          className={`trait-earned ${NEGATIVE_TRAITS.includes(trait) ? 'is-negative' : ''}`}
        >
          <strong>
            {t('personality.earned', { trait: t(`personality.traits.${trait}.name`) })}
          </strong>
          <span>{t(`personality.traits.${trait}.effect`)}</span>
        </p>
      ))}
      {outcome.awards?.map((award) => (
        <p key={award} className="notice notice-highlight">
          {t('awards.earned', { award: t(`awards.${award}`) })}
        </p>
      ))}
      {outcome.contract && (
        <section className="panel draft-result">
          <h3 className="season-summary-title">
            {t('pro.contractSigned', {
              kind: t(`pro.kinds.${outcome.contract.kind}`),
              team: teamDisplayName(outcome.contract.teamId),
            })}
          </h3>
          <p className="draft-result-line">
            {t('pro.contractDetail', {
              amount: formatMoney(outcome.contract.salary),
              count: outcome.contract.years,
              season: outcome.contract.startSeason,
            })}
          </p>
        </section>
      )}
      {outcome.sponsor?.signed && (
        <section className="panel draft-result">
          <h3 className="season-summary-title">
            {t('sponsors.signed', {
              brand: brandName(outcome.sponsor.signed.brandId),
              category: t(`sponsors.categories.${outcome.sponsor.signed.category}`),
            })}
            {outcome.sponsor.signed.signature && ` · ${t('sponsors.signature')}`}
          </h3>
          <p className="draft-result-line">
            {t('sponsors.signedDetail', {
              amount: formatMoney(outcome.sponsor.signed.annual),
              count: outcome.sponsor.signed.years,
              season: outcome.sponsor.signed.startSeason,
            })}
          </p>
          {outcome.sponsor.penalty && (
            <p className="notice">
              {t('sponsors.penalty', { amount: formatMoney(outcome.sponsor.penalty) })}
            </p>
          )}
        </section>
      )}
      {outcome.sponsor?.dropped && (
        <p className="notice notice-error">
          {t('sponsors.dropped', { brand: brandName(outcome.sponsor.dropped) })}
        </p>
      )}
      {outcome.tournament && <TournamentPanel state={state} record={outcome.tournament} />}
      {/* Changement d'équipe (2.14) : pas d'annonce, la fiche du joueur change de club. */}
      {outcome.injury && (
        <p className="notice notice-error">
          {t(`pro.injury.${outcome.injury.severity}`, { count: outcome.injury.games })}
        </p>
      )}
      {outcome.school && !event.dynamic && (
        <p className="notice notice-highlight">{schoolName(outcome.school)}</p>
      )}
      {outcome.ineligible && (
        <p className="notice notice-error">{t('academicsPanel.ineligible')}</p>
      )}
      {outcome.money?.cancelled.map((s) => (
        <p key={s} className="notice notice-error">
          {t('finances.cancelled', { service: t(`services.${s}`) })}
        </p>
      ))}
      {(outcome.newOffers?.length || outcome.stars || outcome.gpa) && (
        <ul className="changes changes-secondary">
          {outcome.stars && (
            <li
              className={outcome.stars.after > outcome.stars.before ? 'change-good' : 'change-bad'}
            >
              {t('recruiting.starsUp', outcome.stars)}
            </li>
          )}
          {outcome.newOffers?.map((tier, i) => (
            <li key={`${tier}-${i}`} className="change-good">
              {t('recruiting.newOffer', { tier: t(`tiers.short.${tier}`) })}
            </li>
          ))}
          {outcome.gpa && Math.abs(outcome.gpa.after - outcome.gpa.before) >= 0.05 && (
            <li className={outcome.gpa.after > outcome.gpa.before ? 'change-good' : 'change-bad'}>
              {t('academicsPanel.gpaChange', {
                before: grade.format(outcome.gpa.before),
                after: grade.format(outcome.gpa.after),
              })}
            </li>
          )}
        </ul>
      )}
      {outcome.money?.entries && outcome.money.entries.length > 0 && (
        <details className="money-details">
          <summary className="panel-subtitle">{t('finances.turnDetails')}</summary>
          <ul className="ledger">
            {outcome.money.entries.map((entry, i) => (
              <li key={i}>
                <span>{ledgerLabel(entry)}</span>
                <span className={entry.amount >= 0 ? 'is-positive' : 'is-danger'}>
                  {formatMoneyDelta(entry.amount, currencyOf(state.finances))}
                </span>
              </li>
            ))}
          </ul>
        </details>
      )}
      {!outcome.seasonSummary && outcome.games && outcome.games.length > 0 && (
        <WeekRecap state={state} games={outcome.games} />
      )}
      {!outcome.seasonSummary && outcome.overall && (outcome.progression?.length ?? 0) > 0 && (
        <p className="progression">
          <strong>{t('game.progression')}</strong>
          {outcome.overall.after !== outcome.overall.before && (
            <span className="overall-up">
              {t('game.overall', { before: outcome.overall.before, after: outcome.overall.after })}
            </span>
          )}
          <span>
            {outcome
              .progression!.slice(0, 6)
              .map((c) => `${t(`attributes.${c.id}`)} ${signed(c.delta)}`)
              .join(' · ')}
            {outcome.progression!.length > 6 ? ' …' : ''}
          </span>
        </p>
      )}
      <div className="actions">
        <button className="button" onClick={next} ref={continueRef}>
          {t('game.continue')}
        </button>
      </div>
    </section>
  );
}
