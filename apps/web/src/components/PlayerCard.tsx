import {
  DREAMS,
  NEGATIVE_TRAITS,
  SUMMARY_IDS,
  ageOn,
  careerEpilogue,
  careerHonours,
  clubRating,
  currencyOf,
  expectedRole,
  groupHonours,
  overallRating,
  playerValue,
  seasonStartDate,
  summaryValues,
  teamOf,
  temperamentOf,
  worldOf,
  type GameState,
} from '@hd/engine';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useAnyTeamName } from '../game/TeamChangeAnnouncement';
import { useGrade } from '../hooks/grade';
import { useSchoolName } from '../hooks/useSchoolName';
import { flagEmoji } from '../lib/flags';
import { formatMoney, formatNumber } from '../lib/money';
import { formatDecimal } from '../lib/locale';
import { NATURE_EMOJI } from '../lib/emoji';
import { TeamLogo } from './TeamLogo';
import { ValueChart, type ValuePoint } from './ValueChart';

/** Étoiles sur 5 (la valeur est déjà sur 0-5). */
function Stars({ count }: { count: number }) {
  return (
    <span className="card-stars" aria-label={`${count}/5`}>
      {'★'.repeat(count)}
      <span className="card-stars-off">{'☆'.repeat(5 - count)}</span>
    </span>
  );
}

/** Section repliable de la carte, avec un résumé à droite du titre quand elle est fermée. */
const signed = (n: number) => (n > 0 ? `+${Math.round(n)}` : String(Math.round(n)));

/** Jauge d'une valeur de vie : couleur selon le niveau, valeur affichée. */
function LifeGauge({ id, value, label }: { id: string; value: number; label: string }) {
  const { t } = useTranslation();
  const tone = value >= 60 ? 'is-high' : value <= 35 ? 'is-low' : 'is-mid';
  return (
    <>
      <span>{t(`personality.values.${id}`)}</span>
      <span className={`card-gauge is-life ${tone}`}>
        <span style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
      </span>
      <strong className="card-life-value">{label}</strong>
    </>
  );
}

function Section({
  title,
  summary,
  open = false,
  children,
}: {
  title: string;
  summary?: ReactNode;
  open?: boolean;
  children: ReactNode;
}) {
  return (
    <details className="card-section" open={open}>
      <summary>
        <span className="card-section-title">{title}</span>
        {summary !== undefined && <span className="card-section-summary">{summary}</span>}
      </summary>
      <div className="card-section-body">{children}</div>
    </details>
  );
}

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

/** Grand écran (carte à côté du choix) : les statistiques s'ouvrent d'office ; sur téléphone, non. */
const wideScreen = () =>
  typeof window !== 'undefined' && window.matchMedia('(min-width: 861px)').matches;

/**
 * Carte joueur, toujours visible pendant la partie : identité, note et sa progression, équipe,
 * rôle et contrat, puis des sections repliables (rêve, valeurs, palmarès, carrière).
 */
export function PlayerCard({ state }: { state: GameState }) {
  const { t } = useTranslation();
  const anyTeamName = useAnyTeamName(state);
  const schoolName = useSchoolName(state);
  const grade = useGrade(state);
  const studying = ['high_school', 'ncaa', 'fr_youth'].includes(state.phase);
  const { identity, position, attributes } = state.player;
  const today = state.clock.date ?? seasonStartDate(state.clock.season);
  const age = ageOn(identity.birthDate, today);
  const overall = overallRating(attributes, position.primary);
  const currency = currencyOf(state.finances);

  // Progression de la note : flèche verte après une hausse, jusqu'au tour suivant.
  const turn = state.clock.turnNumber;
  const previous = useRef(overall);
  const [change, setChange] = useState<{ dir: 'up' | 'down'; turn: number } | undefined>();
  useEffect(() => {
    if (overall !== previous.current) {
      setChange({ dir: overall > previous.current ? 'up' : 'down', turn });
      previous.current = overall;
    }
  }, [overall, turn]);
  const trend = change && change.turn === turn ? change.dir : undefined;

  const reputation = clamp(Math.ceil(state.status.reputation / 20), 1, 5);
  const potential = clamp(Math.round((state.player.hidden.potential - 40) / 12) + 1, 1, 5);

  const teamId = teamOf(state);
  // Changement d'équipe (2.14) : pas d'annonce, la ligne du club s'illumine un instant.
  const previousTeam = useRef(teamId);
  const [arrived, setArrived] = useState(false);
  useEffect(() => {
    const before = previousTeam.current;
    previousTeam.current = teamId;
    if (!before || !teamId || before === teamId) return;
    setArrived(true);
    const timer = window.setTimeout(() => setArrived(false), 2600);
    return () => window.clearTimeout(timer);
  }, [teamId]);
  const teamLabel =
    state.phase === 'high_school' && state.school
      ? schoolName(state.school)
      : anyTeamName({}, teamId);
  const teamRating =
    state.phase === 'nba' || state.phase === 'g_league'
      ? state.pro.teamRating
      : state.phase === 'euro_pro' && teamId && !teamId.startsWith('am.')
        ? clubRating(worldOf(state), teamId)
        : undefined;
  const role = state.season?.role ?? expectedRole(state);
  const contract =
    state.phase === 'nba' || state.phase === 'g_league'
      ? state.pro.contract
      : state.phase === 'euro_pro' && state.europe?.contract?.kind === 'pro'
        ? state.europe.contract
        : undefined;
  const untilYear = contract
    ? Number(contract.startSeason.slice(0, 4)) + contract.years
    : undefined;

  const values = summaryValues(attributes);
  const temperament = temperamentOf(state.personality);
  // Valeurs de vie (2.7) : discipline (0-100), relations avec le coach et le vestiaire (-100 à 100).
  const life: [string, number, string][] = [
    ['discipline', state.personality.discipline, String(Math.round(state.personality.discipline))],
    ['coach', (state.relations.coach + 100) / 2, signed(state.relations.coach)],
    ['teammates', (state.relations.teammates + 100) / 2, signed(state.relations.teammates)],
  ];
  const form = clamp(100 - state.status.fatigue, 0, 100);
  const morale = clamp(state.status.morale, 0, 100);

  const honours = groupHonours(careerHonours(state));
  const titles = honours.filter((g) => g.category === 'title').reduce((s, g) => s + g.count, 0);
  const awards = honours.filter((g) => g.category === 'award');

  const seasons = state.career.seasons;
  const totals = seasons.reduce(
    (sum, s) => ({
      games: sum.games + s.totals.games,
      pts: sum.pts + s.totals.pts,
      reb: sum.reb + s.totals.reb,
      ast: sum.ast + s.totals.ast,
    }),
    { games: 0, pts: 0, reb: 0, ast: 0 },
  );
  const caps = (state.international?.tournaments ?? []).filter((x) => !/^u\d/.test(x.id)).length;
  const earned = careerEpilogue(state).earned;

  // Frise : une ligne par équipe successive (âge à l'arrivée, niveau, équipe).
  const timeline: { key: string; age: number; phase: string; team: string }[] = [];
  for (const s of seasons) {
    const key = s.school?.id ?? s.teamId ?? s.season;
    if (timeline.at(-1)?.key === key) continue;
    timeline.push({
      key,
      age: ageOn(identity.birthDate, seasonStartDate(s.season)),
      phase: s.phase ?? 'high_school',
      team: s.school ? schoolName(s.school) : anyTeamName({}, s.teamId),
    });
  }

  const dream = identity.dream;

  // Valeur marchande : une valeur par saison terminée (depuis la 2.5), puis la valeur actuelle.
  const value = playerValue(state);
  const startYear = (season: string) => Number(season.slice(0, 4));
  const points: ValuePoint[] = [];
  seasons.forEach((s, i) => {
    if (s.value === undefined) return;
    const prev = seasons[i - 1];
    const key = (r: typeof s) => r.school?.id ?? r.teamId;
    points.push({
      year: startYear(s.season),
      value: s.value,
      moved: !!prev && key(prev) !== key(s),
    });
  });
  const current = startYear(state.clock.season);
  if (points.at(-1)?.year !== current) points.push({ year: current, value });
  const peak = points.reduce((best, p) => (p.value > best.value ? p : best), points[0]!);

  return (
    <aside className="player-card">
      <div className="player-card-head">
        <div className="player-card-id">
          <h2 className="player-card-name">
            {identity.firstName} {identity.lastName}
          </h2>
          <p className="player-card-meta">
            {flagEmoji(identity.nationality)} {t(`geo:countries.${identity.nationality}`)} ·{' '}
            {t('profile.age', { age })}
          </p>
          <span className="player-card-chip">
            {position.primary} · {t(`positions.${position.primary}.short`)}
          </span>
          {state.personality.nature ? (
            <span className="player-card-chip is-nature">
              {NATURE_EMOJI[state.personality.nature]}{' '}
              {t(`natures.${state.personality.nature}.name`)}
            </span>
          ) : (
            temperament && (
              <span className={`player-card-chip is-temperament tag-${temperament}`}>
                {t(`personality.temperaments.${temperament}`)}
              </span>
            )
          )}
        </div>
        <div className="player-card-rating">
          <span className="player-card-overall">
            {trend && (
              <span className={`player-card-trend is-${trend}`} aria-hidden="true">
                {trend === 'up' ? '▲' : '▼'}
              </span>
            )}
            {overall}
          </span>
          <span className="player-card-row">
            {t('card.reputation')} <Stars count={reputation} />
          </span>
          <span className="player-card-row">
            {t('card.potential')} <Stars count={potential} />
          </span>
        </div>
      </div>

      {teamId && (
        <div className={`player-card-team ${arrived ? 'is-new-team' : ''}`}>
          <span className="player-card-team-name">
            <TeamLogo id={teamId} label={teamLabel} size="sm" />
            {teamLabel}
          </span>
          <span className="player-card-tags">
            <span className="card-tag">{t(`card.phases.${state.phase}`)}</span>
            {teamRating !== undefined && (
              <span className="card-tag is-rating">{Math.round(teamRating)}</span>
            )}
          </span>
          {(role || contract) && (
            <span className="player-card-contract">
              {role && t(`roles.${role}`)}
              {contract &&
                ` · ${t('card.contract', {
                  amount: formatMoney(contract.salary, currency),
                  year: untilYear,
                })}`}
            </span>
          )}
          {/* Objectif du coach (2.14) : il quitte la carte de choix pour la fiche du joueur. */}
          {state.season?.objective && !state.season.playoffs && (
            <span className="player-card-objective">
              {t('objectives.title')} :{' '}
              {t(`objectives.${state.season.objective.kind}`, {
                target: formatDecimal(state.season.objective.target, 1, 0),
              })}
            </span>
          )}
        </div>
      )}

      {dream && (
        <Section title={t('profile.dream')} summary={t('card.dreamOngoing')}>
          <p className="card-dream">{t(`dreams.${dream}.label`)}</p>
          <dl className="card-grid">
            <dt>{t('card.stake')}</dt>
            <dd>±{DREAMS[dream].stake} pts</dd>
          </dl>
        </Section>
      )}

      <Section title={t('card.stats')} open={wideScreen()}>
        <dl className="card-grid card-values">
          {SUMMARY_IDS.map((id) => (
            <div key={id}>
              <dt>{t(`card.values.${id}`)}</dt>
              <dd>{values[id]}</dd>
            </div>
          ))}
          <div>
            <dt>{t('status.reputation')}</dt>
            <dd>{Math.round(state.status.reputation)}</dd>
          </div>
          {studying && (
            <div>
              <dt>{grade.gauge}</dt>
              <dd className={grade.tone(state.academics.gpa) === 'is-danger' ? 'is-danger' : ''}>
                {grade.format(state.academics.gpa)}
              </dd>
            </div>
          )}
        </dl>
        <div className="card-gauges">
          <span>{t('card.form')}</span>
          <span className="card-gauge is-form">
            <span style={{ width: `${form}%` }} />
          </span>
          <span>{t('status.morale')}</span>
          <span className="card-gauge is-morale">
            <span style={{ width: `${morale}%` }} />
          </span>
        </div>
      </Section>

      <Section
        title={t('personality.title')}
        summary={
          temperament ? t(`personality.temperaments.${temperament}`) : t('personality.forming')
        }
      >
        {temperament && (
          <p className="card-temperament">{t(`personality.describe.${temperament}`)}</p>
        )}
        <div className="card-gauges card-life">
          {life.map(([id, value, label]) => (
            <LifeGauge key={id} id={id} value={value} label={label} />
          ))}
        </div>
        <h4 className="card-subtitle">{t('personality.styleTitle')}</h4>
        {state.personality.style ? (
          <p className="card-style">
            <strong>{t(`personality.styles.${state.personality.style}.name`)}</strong>
            <span>{t(`personality.styles.${state.personality.style}.describe`)}</span>
          </p>
        ) : (
          <p className="card-empty">{t('personality.styleLater')}</p>
        )}
        <h4 className="card-subtitle">{t('personality.traitsTitle')}</h4>
        {(state.personality.traits ?? []).length === 0 ? (
          <p className="card-empty">{t('personality.noTrait')}</p>
        ) : (
          <ul className="card-traits">
            {state.personality.traits!.map((trait) => (
              <li
                key={trait.id}
                className={NEGATIVE_TRAITS.includes(trait.id) ? 'is-negative' : ''}
              >
                <strong>{t(`personality.traits.${trait.id}.name`)}</strong>
                <span>{t(`personality.traits.${trait.id}.effect`)}</span>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section
        title={t('card.palmares')}
        summary={titles > 0 ? t('card.titles', { count: titles }) : t('card.noTitle')}
      >
        {titles === 0 && awards.length === 0 ? (
          <p className="card-empty">{t('card.palmaresEmpty')}</p>
        ) : (
          <dl className="card-grid">
            <dt>{t('card.titlesWon')}</dt>
            <dd>{titles}</dd>
            <dt>{t('card.awards')}</dt>
            <dd>{awards.reduce((s, g) => s + g.count, 0)}</dd>
          </dl>
        )}
      </Section>

      <Section title={t('card.career')}>
        <dl className="card-grid card-career">
          <div>
            <dt>{t('card.games')}</dt>
            <dd>{formatNumber(totals.games)}</dd>
          </div>
          <div>
            <dt>{t('card.seasons')}</dt>
            <dd>{seasons.length}</dd>
          </div>
          <div>
            <dt>{t('card.points')}</dt>
            <dd>{formatNumber(totals.pts)}</dd>
          </div>
          <div>
            <dt>
              {flagEmoji(identity.nationality)} {t('card.caps')}
            </dt>
            <dd>{caps}</dd>
          </div>
          <div>
            <dt>{t('card.rebounds')}</dt>
            <dd>{formatNumber(totals.reb)}</dd>
          </div>
          <div>
            <dt>{t('card.assists')}</dt>
            <dd>{formatNumber(totals.ast)}</dd>
          </div>
        </dl>
        <p className="card-earned">
          <span>{t('card.earned')}</span>
          <strong>{formatMoney(earned, currency)}</strong>
        </p>
        <div className="card-value">
          <div>
            <span className="card-value-label">{t('card.valueNow')}</span>
            <strong>{formatMoney(value, currency)}</strong>
          </div>
          <div className="card-value-peak">
            <span className="card-value-label">{t('card.valuePeak')}</span>
            <strong>{formatMoney(peak.value, currency)}</strong>
            <span>{peak.year === current ? t('card.valueOngoing') : peak.year}</span>
          </div>
        </div>
        {points.length > 1 && <ValueChart points={points} label={t('card.valueChart')} />}
        {points.some((p) => p.moved) && <p className="card-note">{t('card.valueMoves')}</p>}
        {timeline.length === 0 ? (
          <p className="card-empty">{t('card.timelineEmpty')}</p>
        ) : (
          <ol className="card-timeline">
            {timeline.map((step) => (
              <li key={step.key}>
                <strong>{t('card.ageShort', { age: step.age })}</strong>
                <span className="card-tag">{t(`card.phases.${step.phase}`)}</span>
                <span>{step.team}</span>
              </li>
            ))}
          </ol>
        )}
      </Section>

      <footer className="player-card-footer">
        {state.clock.season} ·{' '}
        {t('card.fortune', { amount: formatMoney(state.finances.cash, currency) })}
      </footer>
    </aside>
  );
}
