import {
  QUEST_REWARDS,
  REROLL_COST,
  STREAK_REWARDS,
  WEEKLY_REWARD,
  dailyQuests,
  weeklyChallenges,
  type Profile,
} from '@hd/engine';
import { useTranslation } from 'react-i18next';
import { PageHeader } from '../components/PageHeader';
import { EMOJI } from '../lib/emoji';

function SectionTitle({ emoji, children }: { emoji: string; children: string }) {
  return (
    <h3 className="quests-heading">
      <span className="section-emoji" aria-hidden="true">
        {emoji}
      </span>
      {children}
    </h3>
  );
}

interface QuestsScreenProps {
  profile: Profile;
  today: string;
  onReroll: (slot: 0 | 1 | 2) => void;
  onBack: () => void;
}

/** Quêtes du jour, défi de la semaine, défi légendaire et série de jours joués. */
export function QuestsScreen({ profile, today, onReroll, onBack }: QuestsScreenProps) {
  const { t } = useTranslation();
  const day = profile.quests[today] ?? { done: [], rerolls: {} };
  const quests = dailyQuests(today, day.rerolls);
  const { week, weekly, legendary } = weeklyChallenges(today);
  const progress = profile.weekly[week] ?? { count: 0, done: false, legendaryDone: false };
  const { streak } = profile;
  const nextStep = STREAK_REWARDS.find((r) => r.days > streak.current);

  return (
    <main className="badges-screen quests-screen">
      <PageHeader emoji={EMOJI.quests} title={t('quests.title')} onBack={onBack} />

      <section className="panel streak-card">
        <span className="streak-flame" aria-hidden="true">
          {EMOJI.streak}
        </span>
        <strong className="streak-count">{streak.current}</strong>
        <span>{t('quests.streakDays', { count: streak.current })}</span>
        <p className="notice">
          {t('quests.jokers', { count: streak.jokers })}
          {nextStep &&
            ` · ${t('quests.nextStep', { days: nextStep.days, tokens: nextStep.tokens })}`}
        </p>
        <div className="streak-stats">
          <span>
            <strong>{streak.best}</strong> {t('quests.best')}
          </span>
          <span>
            <strong>
              <span aria-hidden="true">{EMOJI.tokens}</span> {profile.tokens}
            </strong>{' '}
            {t('quests.tokens')}
          </span>
        </div>
      </section>

      <SectionTitle emoji={EMOJI.daily}>{t('quests.daily')}</SectionTitle>
      {quests.map((quest, slot) => {
        const done = day.done.includes(quest.id);
        return (
          <article key={quest.id} className={`panel quest ${done ? 'is-done' : ''}`}>
            <div>
              <strong>{t(`quests.list.${quest.id}`)}</strong>{' '}
              <em className={`quest-tier tier-${quest.tier}`}>{t(`quests.tiers.${quest.tier}`)}</em>
              {!done && (
                <button
                  className="quest-reroll"
                  onClick={() => onReroll(slot as 0 | 1 | 2)}
                  disabled={profile.tokens < REROLL_COST}
                >
                  {t('quests.reroll', { cost: REROLL_COST })}
                </button>
              )}
            </div>
            <span className="quest-reward">
              {done ? '✓' : '○'} +{QUEST_REWARDS[quest.tier]}
            </span>
          </article>
        );
      })}

      <SectionTitle emoji={EMOJI.weekly}>{t('quests.weekly')}</SectionTitle>
      <article className={`panel quest ${progress.done ? 'is-done' : ''}`}>
        <div>
          <strong>{t(`quests.list.${weekly.id}`, { goal: weekly.goal })}</strong>
          <div className="progress-bar">
            <span
              style={{ width: `${(Math.min(progress.count, weekly.goal) / weekly.goal) * 100}%` }}
            />
          </div>
          <small>
            {Math.min(progress.count, weekly.goal)}/{weekly.goal}
          </small>
        </div>
        <span className="quest-reward">
          {progress.done ? '✓' : '○'} +{WEEKLY_REWARD}
        </span>
      </article>

      <SectionTitle emoji={EMOJI.legendary}>{t('quests.legendary')}</SectionTitle>
      <article className={`panel quest quest-legendary ${progress.legendaryDone ? 'is-done' : ''}`}>
        <div>
          <strong>{t(`quests.list.${legendary.id}`)}</strong>
        </div>
        <span className="quest-reward">
          {progress.legendaryDone ? '✓' : '○'} +{QUEST_REWARDS.legendary}
        </span>
      </article>

      <p className="notice">{t('quests.hint')}</p>
    </main>
  );
}
