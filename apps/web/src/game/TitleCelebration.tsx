import type { GameState, Outcome } from '@hd/engine';
import { useTranslation } from 'react-i18next';
import { TeamLogo } from '../components/TeamLogo';
import { useTitleName } from '../hooks/useClubName';
import { useQuietFocus } from '../hooks/useQuietFocus';

/** Titres et distinctions gagnés pendant le tour, à célébrer. */
export function useCelebration(outcome: Outcome) {
  const { t } = useTranslation();
  const titleName = useTitleName();
  const titles: string[] = [];
  const honours: string[] = [];
  const summary = outcome.seasonSummary;
  if (summary?.playoffs.champion) {
    const phase = summary.phase ?? 'high_school';
    titles.push(
      phase === 'fr_youth' || phase === 'euro_pro'
        ? titleName(summary.league)
        : t(
            {
              nba: 'honours.nba_champion',
              ncaa: 'honours.ncaa_champion',
              g_league: 'honours.g_league_champion',
              high_school: 'honours.state_champion',
            }[phase],
          ),
    );
  }
  for (const award of outcome.awards ?? []) {
    if (award === 'champion') continue;
    if (award.endsWith('_champion')) titles.push(t(`honours.${award}`));
    else honours.push(t(`awards.${award}`));
  }
  const tournament = outcome.tournament;
  if (tournament?.medal) titles.push(t(`honours.${tournament.id}_${tournament.medal}`));
  return { titles, honours, teamId: summary?.teamId };
}

const CONFETTI = Array.from({ length: 24 }, (_, i) => i);

/** Écran de célébration : l'intitulé exact du titre, le logo de l'équipe, les distinctions. */
export function TitleCelebration({
  state,
  titles,
  honours,
  teamId,
  onClose,
}: {
  state: GameState;
  titles: string[];
  honours: string[];
  teamId?: string | undefined;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const closeRef = useQuietFocus<HTMLButtonElement>();
  return (
    <div className="celebration" role="dialog" aria-modal="true" aria-label={titles[0]}>
      <div className="celebration-confetti" aria-hidden="true">
        {CONFETTI.map((i) => (
          <span
            key={i}
            style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i % 8) * 0.15}s` }}
          />
        ))}
      </div>
      <div className="celebration-card">
        <div className="celebration-trophy" aria-hidden="true">
          🏆
        </div>
        {teamId && <TeamLogo id={teamId} size="lg" />}
        <p className="celebration-kicker">
          {t('celebration.kicker', { name: state.player.identity.lastName })}
        </p>
        {titles.map((title) => (
          <h2 key={title} className="celebration-title">
            {title}
          </h2>
        ))}
        {honours.length > 0 && (
          <p className="celebration-honours">
            {t('celebration.honours')} {honours.join(' · ')}
          </p>
        )}
        <button className="button" onClick={onClose} ref={closeRef}>
          {t('celebration.continue')}
        </button>
      </div>
    </div>
  );
}
