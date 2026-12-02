import {
  BADGE_CATEGORIES,
  PLATINUM,
  availableBadges,
  type BadgeUnlock,
  type Profile,
} from '@hd/engine';
import { useTranslation } from 'react-i18next';
import { PageHeader } from '../components/PageHeader';
import { BADGE_CATEGORY_EMOJI, EMOJI } from '../lib/emoji';

function BadgeCard({
  id,
  unlock,
  secret,
  emoji,
}: {
  id: string;
  unlock?: BadgeUnlock;
  secret?: boolean;
  emoji: string;
}) {
  const { t } = useTranslation();
  const hidden = secret && !unlock;
  return (
    <article
      className={`badge-card ${unlock ? 'is-unlocked' : 'is-locked'} ${id === PLATINUM ? 'is-platinum' : ''}`}
    >
      <span className="badge-emoji" aria-hidden="true">
        {unlock ? emoji : EMOJI.locked}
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
      <PageHeader emoji={EMOJI.badges} title={t('badges.title')} onBack={onBack} />
      <section className="panel page-summary">
        <p className="page-summary-line">{t('badges.progress', { count, total })}</p>
        <div
          className="progress-bar"
          role="progressbar"
          aria-valuenow={count}
          aria-valuemax={total}
        >
          <span style={{ width: `${(count / total) * 100}%` }} />
        </div>
        <div className="badge-grid">
          <BadgeCard id={PLATINUM} unlock={profile.badges[PLATINUM]} emoji={EMOJI.platinum} />
        </div>
      </section>
      {BADGE_CATEGORIES.map((category) => {
        const list = availableBadges().filter((b) => b.category === category);
        const unlocked = list.filter((b) => profile.badges[b.id]).length;
        return (
          <section key={category} className="panel badge-category">
            <h3>
              <span>
                <span className="section-emoji" aria-hidden="true">
                  {BADGE_CATEGORY_EMOJI[category]}
                </span>
                {t(`badges.categories.${category}`)}
              </span>
              <span className="badge-category-count">
                {unlocked}/{list.length}
              </span>
            </h3>
            <div className="badge-grid">
              {list.map((b) => (
                <BadgeCard
                  key={b.id}
                  id={b.id}
                  unlock={profile.badges[b.id]}
                  secret={b.secret}
                  emoji={BADGE_CATEGORY_EMOJI[category] ?? EMOJI.badges}
                />
              ))}
            </div>
          </section>
        );
      })}
    </main>
  );
}
