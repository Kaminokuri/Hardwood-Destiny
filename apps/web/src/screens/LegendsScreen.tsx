import {
  careerRank,
  profileStats,
  type CareerEntry,
  type Currency,
  type Profile,
  type SheetSeason,
} from '@hd/engine';
import { teamDisplayName } from '@hd/data';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { useClubName } from '../hooks/useClubName';
import { useCollegeName } from '../hooks/useCollegeName';
import { flagEmoji } from '../lib/flags';
import { formatMoney } from '../lib/money';
import { formatDecimal } from '../lib/locale';

type Sort = 'recent' | 'points' | 'nba';

interface LegendsScreenProps {
  profile: Profile;
  onBack: () => void;
  onPin: (id: string, pinned: boolean) => void;
  onDelete: (id: string) => void;
}

/**
 * Vestiaire des légendes (2.9) : toutes les carrières terminées, triées, classées, épinglées ou
 * effacées ; une fiche détaillée saison par saison ; la comparaison de deux carrières.
 */
export function LegendsScreen({ profile, onBack, onPin, onDelete }: LegendsScreenProps) {
  const { t } = useTranslation();
  const [sort, setSort] = useState<Sort>('recent');
  const [openId, setOpenId] = useState<string>();
  const [compare, setCompare] = useState<string[]>([]);
  const [comparing, setComparing] = useState(false);
  const [deleting, setDeleting] = useState<CareerEntry>();
  const { record } = profileStats(profile);

  const careers = useMemo(() => {
    const list = profile.careers.map((c, i) => ({ c, i }));
    list.sort((a, b) => {
      if (!!a.c.pinned !== !!b.c.pinned) return a.c.pinned ? -1 : 1;
      if (sort === 'points') return b.c.points - a.c.points;
      if (sort === 'nba') return b.c.nbaSeasons - a.c.nbaSeasons || b.c.points - a.c.points;
      return b.i - a.i;
    });
    return list.map((x) => x.c);
  }, [profile.careers, sort]);

  const open = profile.careers.find((c) => c.id === openId);
  const toggleCompare = (id: string) =>
    setCompare((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id].slice(-2)));

  const confirmDelete = deleting && (
    <ConfirmDialog
      title={t('legends.deleteTitle')}
      message={t('legends.deleteMessage', {
        name: `${deleting.firstName} ${deleting.lastName}`,
      })}
      confirmLabel={t('legends.deleteConfirm')}
      cancelLabel={t('dialogs.cancel')}
      onConfirm={() => {
        onDelete(deleting.id);
        setCompare((ids) => ids.filter((x) => x !== deleting.id));
        setOpenId(undefined);
        setDeleting(undefined);
      }}
      onCancel={() => setDeleting(undefined)}
    />
  );

  if (open) {
    return (
      <main className="badges-screen legends-screen">
        <button className="button button-ghost back-button" onClick={() => setOpenId(undefined)}>
          ← {t('legends.backToList')}
        </button>
        <CareerSheetView
          entry={open}
          rank={careerRank(profile, open.id)}
          isRecord={open.points === record}
          onPin={() => onPin(open.id, !open.pinned)}
          onDelete={() => setDeleting(open)}
        />
        {confirmDelete}
      </main>
    );
  }

  if (comparing && compare.length === 2) {
    const pair = compare.map((id) => profile.careers.find((c) => c.id === id)!);
    return (
      <main className="badges-screen legends-screen">
        <button className="button button-ghost back-button" onClick={() => setComparing(false)}>
          ← {t('legends.backToList')}
        </button>
        <h2 className="screen-title">{t('legends.compareTitle')}</h2>
        <CompareView a={pair[0]!} b={pair[1]!} profile={profile} />
      </main>
    );
  }

  return (
    <main className="badges-screen legends-screen">
      <button className="button button-ghost back-button" onClick={onBack}>
        ← {t('home.back')}
      </button>
      <h2 className="screen-title">{t('legends.title')}</h2>
      {careers.length === 0 ? (
        <p className="caption">{t('legends.empty')}</p>
      ) : (
        <>
          <div className="legends-toolbar">
            <div className="tabs" role="tablist">
              {(['recent', 'points', 'nba'] as const).map((id) => (
                <button
                  key={id}
                  role="tab"
                  aria-selected={sort === id}
                  className={sort === id ? 'is-selected' : ''}
                  onClick={() => setSort(id)}
                >
                  {t(`legends.sort.${id}`)}
                </button>
              ))}
            </div>
            <button
              className="button"
              disabled={compare.length !== 2}
              onClick={() => setComparing(true)}
            >
              {t('legends.compare', { count: compare.length })}
            </button>
          </div>
          <ul className="legends-list">
            {careers.map((c) => (
              <li
                key={c.id}
                className={`legend-card ${c.points === record ? 'is-record' : ''} ${
                  c.pinned ? 'is-pinned' : ''
                }`}
              >
                <button className="legend-open" onClick={() => setOpenId(c.id)}>
                  <span className="legend-rank">#{careerRank(profile, c.id)}</span>
                  <span className="legend-who">
                    <strong>
                      {flagEmoji(c.nationality)} {c.firstName} {c.lastName}
                    </strong>
                    <small>
                      {t(`positions.${c.position}.short`)} · {c.years} ·{' '}
                      {t(`end.legacy.${c.legacy}`)}
                    </small>
                  </span>
                  <span className="legend-points">
                    {c.points === record && <em>{t('gallery.record')}</em>}
                    {t('gallery.points', { points: c.points })}
                  </span>
                </button>
                <div className="legend-actions">
                  <label className="legend-compare">
                    <input
                      type="checkbox"
                      checked={compare.includes(c.id)}
                      onChange={() => toggleCompare(c.id)}
                    />
                    {t('legends.select')}
                  </label>
                  <button
                    className="button button-ghost legend-pin"
                    aria-pressed={!!c.pinned}
                    onClick={() => onPin(c.id, !c.pinned)}
                  >
                    {t(c.pinned ? 'legends.unpin' : 'legends.pin')}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
      {confirmDelete}
    </main>
  );
}

/** Nom d'une équipe de la fiche : université, club européen ou franchise. */
function useTeamLabel() {
  const collegeName = useCollegeName();
  const clubName = useClubName();
  return (season: SheetSeason) => {
    if (!season.teamId) return '';
    if (season.phase === 'ncaa') return collegeName(season.teamId);
    if (season.phase === 'fr_youth' || season.phase === 'euro_pro') return clubName(season.teamId);
    return teamDisplayName(season.teamId);
  };
}

const perGame = (total: number, games: number) =>
  games > 0 ? formatDecimal(total / games, 1) : '–';

/** Fiche détaillée d'une carrière : identité, personnalité, rêve, saison par saison. */
function CareerSheetView({
  entry,
  rank,
  isRecord,
  onPin,
  onDelete,
}: {
  entry: CareerEntry;
  rank: number;
  isRecord: boolean;
  onPin: () => void;
  onDelete: () => void;
}) {
  const { t } = useTranslation();
  const teamLabel = useTeamLabel();
  const [copied, setCopied] = useState(false);
  const sheet = entry.sheet;
  const share = async () => {
    const lines = [
      `${entry.firstName} ${entry.lastName} · ${t(`positions.${entry.position}.short`)} · ${entry.years}`,
      `${t(`end.legacy.${entry.legacy}`)} · ${t('gallery.points', { points: entry.points })}`,
      ...(sheet?.traits.length
        ? [sheet.traits.map((id) => t(`personality.traits.${id}.name`)).join(' · ')]
        : []),
      t('legends.shareFooter'),
    ];
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section className="panel career-sheet">
      <header className="career-sheet-head">
        <span className="legend-rank">#{rank}</span>
        <div>
          <h2 className="screen-title">
            {flagEmoji(entry.nationality)} {entry.firstName} {entry.lastName}
          </h2>
          <p className="career-sheet-sub">
            {t(`positions.${entry.position}.short`)} · {entry.years} ·{' '}
            {t(`end.legacy.${entry.legacy}`)}
          </p>
        </div>
        <strong className="legend-points">
          {isRecord && <em>{t('gallery.record')}</em>}
          {t('gallery.points', { points: entry.points })}
        </strong>
      </header>

      {!sheet ? (
        <p className="card-empty">{t('legends.noSheet')}</p>
      ) : (
        <>
          <dl className="career-sheet-facts">
            {sheet.temperament && (
              <div>
                <dt>{t('personality.title')}</dt>
                <dd>{t(`personality.temperaments.${sheet.temperament}`)}</dd>
              </div>
            )}
            {sheet.style && (
              <div>
                <dt>{t('personality.styleTitle')}</dt>
                <dd>{t(`personality.styles.${sheet.style}.name`)}</dd>
              </div>
            )}
            {sheet.dream && (
              <div>
                <dt>{t('profile.dream')}</dt>
                <dd className={sheet.dreamAchieved ? 'is-up' : 'is-down'}>
                  {t(`dreams.${sheet.dream}.label`)} ·{' '}
                  {t(sheet.dreamAchieved ? 'legends.dreamDone' : 'legends.dreamMissed')}
                </dd>
              </div>
            )}
            <div>
              <dt>{t('card.earned')}</dt>
              <dd>{formatMoney(sheet.earned, sheet.currency as Currency)}</dd>
            </div>
            {sheet.peakValue !== undefined && (
              <div>
                <dt>{t('card.valuePeak')}</dt>
                <dd>{formatMoney(sheet.peakValue, sheet.currency as Currency)}</dd>
              </div>
            )}
          </dl>
          {sheet.traits.length > 0 && (
            <ul className="career-sheet-traits">
              {sheet.traits.map((id) => (
                <li key={id}>{t(`personality.traits.${id}.name`)}</li>
              ))}
            </ul>
          )}
          <div className="career-sheet-table">
            <table>
              <thead>
                <tr>
                  <th>{t('legends.table.season')}</th>
                  <th>{t('legends.table.team')}</th>
                  <th>{t('legends.table.role')}</th>
                  <th>{t('legends.table.games')}</th>
                  <th>{t('legends.table.pts')}</th>
                  <th>{t('legends.table.reb')}</th>
                  <th>{t('legends.table.ast')}</th>
                  <th>{t('legends.table.honours')}</th>
                </tr>
              </thead>
              <tbody>
                {sheet.seasons.map((s, i) => (
                  <tr key={i} className={s.champion ? 'is-champion' : ''}>
                    <td>{s.season}</td>
                    <td>{teamLabel(s) || t(`card.phases.${s.phase}`)}</td>
                    <td>{s.role === 'redshirt' ? t('ncaa.redshirt') : t(`roles.${s.role}`)}</td>
                    <td>{s.games}</td>
                    <td>{perGame(s.pts, s.games)}</td>
                    <td>{perGame(s.reb, s.games)}</td>
                    <td>{perGame(s.ast, s.games)}</td>
                    <td>
                      {[
                        ...(s.champion ? [t('legends.champion')] : []),
                        ...(s.awards ?? []).map((a) => t(`awards.${a}`)),
                      ].join(' · ')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      <div className="actions career-sheet-actions">
        <button className="button" onClick={() => void share()}>
          {t(copied ? 'legends.copied' : 'legends.share')}
        </button>
        <button className="button button-ghost" onClick={onPin}>
          {t(entry.pinned ? 'legends.unpin' : 'legends.pin')}
        </button>
        <button className="button button-ghost button-danger" onClick={onDelete}>
          {t('legends.delete')}
        </button>
      </div>
    </section>
  );
}

/** Totaux de carrière d'une fiche : matchs, moyennes, titres, distinctions. */
function totals(entry: CareerEntry) {
  const seasons = entry.sheet?.seasons ?? [];
  const sum = (k: 'games' | 'pts' | 'reb' | 'ast') => seasons.reduce((s, x) => s + x[k], 0);
  const games = sum('games');
  return {
    games,
    pts: perGame(sum('pts'), games),
    reb: perGame(sum('reb'), games),
    ast: perGame(sum('ast'), games),
    titles: seasons.filter((s) => s.champion).length,
    awards: seasons.reduce((n, s) => n + (s.awards?.length ?? 0), 0),
  };
}

/** Deux carrières côte à côte. */
function CompareView({ a, b, profile }: { a: CareerEntry; b: CareerEntry; profile: Profile }) {
  const { t } = useTranslation();
  const ta = totals(a);
  const tb = totals(b);
  const rows: [string, string | number, string | number][] = [
    [
      t('legends.compareRows.rank'),
      `#${careerRank(profile, a.id)}`,
      `#${careerRank(profile, b.id)}`,
    ],
    [t('legends.compareRows.points'), a.points, b.points],
    [t('legends.compareRows.legacy'), t(`end.legacy.${a.legacy}`), t(`end.legacy.${b.legacy}`)],
    [t('legends.compareRows.nba'), a.nbaSeasons, b.nbaSeasons],
    [t('legends.compareRows.games'), ta.games, tb.games],
    [t('legends.table.pts'), ta.pts, tb.pts],
    [t('legends.table.reb'), ta.reb, tb.reb],
    [t('legends.table.ast'), ta.ast, tb.ast],
    [t('legends.compareRows.titles'), ta.titles, tb.titles],
    [t('legends.compareRows.awards'), ta.awards, tb.awards],
    [
      t('personality.traitsTitle'),
      a.sheet?.traits.map((id) => t(`personality.traits.${id}.name`)).join(', ') || '–',
      b.sheet?.traits.map((id) => t(`personality.traits.${id}.name`)).join(', ') || '–',
    ],
  ];
  return (
    <section className="panel compare-view">
      <table>
        <thead>
          <tr>
            <th />
            <th>
              {flagEmoji(a.nationality)} {a.firstName} {a.lastName}
            </th>
            <th>
              {flagEmoji(b.nationality)} {b.firstName} {b.lastName}
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([label, x, y]) => (
            <tr key={label}>
              <th>{label}</th>
              <td>{x}</td>
              <td>{y}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {(!a.sheet || !b.sheet) && <p className="card-empty">{t('legends.noSheet')}</p>}
    </section>
  );
}
