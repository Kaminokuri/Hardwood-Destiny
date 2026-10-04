import {
  BADGE_CATEGORIES,
  PLATINUM,
  availableBadges,
  type BadgeUnlock,
  type Profile,
} from '@hd/engine';
import { useTranslation } from 'react-i18next';

const ICONS: Record<string, string> = {
  platinum: '💎',
  prodigy: '🐣',
  five_star: '⭐',
  one_and_done: '🎓',
  teen_lottery: '🎟️',
  rookie_of_year: '🌱',
  all_star: '🌟',
  all_star_10: '✨',
  mvp: '👑',
  mvp_3: '🏛️',
  dpoy: '🧱',
  finals_mvp: '🏆',
  state_champion: '🏫',
  ncaa_champion: '✂️',
  nba_champion: '💍',
  dynasty: '🐉',
  triple_crown: '🔱',
  g_league_champion: '🌒',
  points_10k: '🏀',
  points_25k: '🔥',
  scoring_30: '🎯',
  triple_double: '📈',
  iron_man: '🦾',
  undrafted_to_nba: '🚪',
  juco_to_nba: '🛤️',
  one_team: '❤️',
  globetrotter: '🧳',
  longevity: '🦁',
  scholar: '📚',
  hall_of_fame: '🏛',
  hundred_million: '💰',
  signature_shoe: '👟',
  philanthropist: '🤲',
  broke: '💸',
  youth_team_usa: '🎽',
  insep: '🎓',
  french_champion: '🐓',
  euroleague_winner: '🏆',
  euro_mvp: '⭐',
  eurobasket_gold: '🇪🇺',
  europe_to_nba: '✈️',
  youth_gold: '🏅',
  world_champion: '🌍',
  olympic_gold: '🥇',
  golden_triple: '👑',
};

function BadgeCard({ id, unlock, secret }: { id: string; unlock?: BadgeUnlock; secret?: boolean }) {
  const { t } = useTranslation();
  const hidden = secret && !unlock;
  return (
    <article
      className={`badge-card ${unlock ? 'is-unlocked' : 'is-locked'} ${id === PLATINUM ? 'is-platinum' : ''}`}
    >
      <span className="badge-icon" aria-hidden>
        {unlock ? ICONS[id] : hidden ? '❔' : '🔒'}
      </span>
      <strong>{hidden ? t('badges.secret') : t(`badges.list.${id}.name`)}</strong>
      <em>
        {hidden
          ? t('badges.secretHint')
          : unlock
            ? t(`badges.list.${id}.description`)
            : t(`badges.list.${id}.hint`)}
      </em>
      {unlock && (
        <small className="badge-unlock">
          {t('badges.unlockedWith', {
            name: `${unlock.firstName} ${unlock.lastName}`,
            position: t(`positions.${unlock.position}.short`),
            years: unlock.years,
          })}
        </small>
      )}
    </article>
  );
}

/** Badges façon trophées : par catégorie, jusqu'au Platine. */
export function BadgesScreen({ profile, onBack }: { profile: Profile; onBack: () => void }) {
  const { t } = useTranslation();
  const total = availableBadges().length + 1;
  const count = Object.keys(profile.badges).length;
  return (
    <main className="badges-screen">
      <button className="button button-ghost back-button" onClick={onBack}>
        ← {t('home.back')}
      </button>
      <h2 className="screen-title">{t('badges.title')}</h2>
      <p className="caption">{t('badges.progress', { count, total })}</p>
      <div className="progress-bar" role="progressbar" aria-valuenow={count} aria-valuemax={total}>
        <span style={{ width: `${(count / total) * 100}%` }} />
      </div>
      <div className="badge-grid">
        <BadgeCard id={PLATINUM} unlock={profile.badges[PLATINUM]} />
      </div>
      {BADGE_CATEGORIES.map((category) => {
        const list = availableBadges().filter((b) => b.category === category);
        const unlocked = list.filter((b) => profile.badges[b.id]).length;
        return (
          <section key={category} className="badge-category">
            <h3>
              {t(`badges.categories.${category}`)}
              <span>
                {unlocked}/{list.length}
              </span>
            </h3>
            <div className="badge-grid">
              {list.map((b) => (
                <BadgeCard key={b.id} id={b.id} unlock={profile.badges[b.id]} secret={b.secret} />
              ))}
            </div>
          </section>
        );
      })}
    </main>
  );
}

export { ICONS as BADGE_ICONS };
