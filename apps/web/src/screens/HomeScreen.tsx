import {
  BADGES,
  ageOn,
  overallRating,
  profileStats,
  seasonStartDate,
  teamOf,
  type GameState,
  type Profile,
} from '@hd/engine';
import { flagEmoji } from '../lib/flags';
import { useTeamName } from '../hooks/useTeamName';
import { TeamLogo } from '../components/TeamLogo';
import { useTranslation } from 'react-i18next';
import type { SaveStatus } from '../save/useIronmanSave';
import { HomeHeader } from '../components/HomeHeader';

interface HomeScreenProps {
  careerStatus: SaveStatus;
  profile: Profile;
  /** Commencer ou reprendre la carrière. */
  onCareer: () => void;
  /** Lancer une nouvelle carrière (avec confirmation si une partie est en cours). */
  onNewCareer: () => void;
  /** Supprime une sauvegarde irrécupérable (sans confirmation : elle est déjà perdue). */
  onAbandonBroken: () => void;
  onBadges: () => void;
  onGallery: () => void;
  onQuests: () => void;
  onShop: () => void;
}

/** Carrière en cours : le joueur, son équipe, sa saison et sa note. */
function OngoingCareer({ state }: { state: GameState }) {
  const { t } = useTranslation();
  const teamName = useTeamName(state);
  const { identity, position, attributes } = state.player;
  const age = ageOn(identity.birthDate, state.clock.date ?? seasonStartDate(state.clock.season));
  const team = teamOf(state);
  return (
    <div className="career-hero-player">
      <div className="career-hero-who">
        <strong className="career-hero-name">
          {identity.firstName} {identity.lastName}
        </strong>
        <span>
          {flagEmoji(identity.nationality)} {t(`positions.${position.primary}.short`)} ·{' '}
          {t('profile.age', { age })}
        </span>
        <span className="career-hero-team">
          {team && <TeamLogo id={team} label={teamName(team)} size="sm" />}
          {team ? teamName(team) : t(`card.phases.${state.phase}`)} ·{' '}
          {t('career.season', { season: state.clock.season })}
        </span>
      </div>
      <span className="career-hero-overall" aria-label={t('profile.overall')}>
        {overallRating(attributes, position.primary)}
      </span>
    </div>
  );
}

/** Menu d'accueil : la barre du haut (langue, profil), puis la carrière joueur. */
export function HomeScreen({
  careerStatus,
  profile,
  onCareer,
  onNewCareer,
  onAbandonBroken,
  onBadges,
  onGallery,
  onQuests,
  onShop,
}: HomeScreenProps) {
  const { t } = useTranslation();
  const stats = profileStats(profile);
  const ongoing = careerStatus.kind === 'ready' ? careerStatus.state : undefined;

  return (
    <main className="home home-menu">
      <HomeHeader
        entries={[
          { id: 'gallery', label: t('home.gallery'), onClick: onGallery },
          { id: 'badges', label: t('home.badges'), onClick: onBadges },
          {
            id: 'quests',
            label: t('header.quests'),
            detail: t('header.streak', { count: profile.streak.current }),
            onClick: onQuests,
          },
          {
            id: 'shop',
            label: t('header.shop'),
            detail: t('header.tokens', { count: profile.tokens }),
            onClick: onShop,
          },
        ]}
      />
      <h1 className="logo">
        <span>Hardwood</span>
        <span className="logo-accent">Destiny</span>
      </h1>
      <p className="home-stats">
        {stats.careers > 0
          ? t('home.stats', { ...stats, total: BADGES.length + 1 })
          : t('home.noStats')}
      </p>

      <section className="career-hero" aria-labelledby="career-hero-title">
        <span className="career-hero-label">
          {t(ongoing ? 'home.career.ongoingLabel' : 'modes.career.label')}
        </span>
        {careerStatus.kind === 'broken' ? (
          <>
            <p className="notice notice-error">
              {t(
                careerStatus.reason === 'obsolete' ? 'errors.saveObsolete' : 'errors.saveCorrupted',
              )}
            </p>
            <button className="button career-hero-primary" onClick={onAbandonBroken}>
              {t('home.abandon')}
            </button>
          </>
        ) : ongoing ? (
          <>
            <OngoingCareer state={ongoing} />
            <button
              className="button career-hero-primary"
              onClick={onCareer}
              id="career-hero-title"
            >
              {t('home.career.resume')}
            </button>
            <button className="button button-ghost career-hero-secondary" onClick={onNewCareer}>
              {t('home.newCareer')}
            </button>
          </>
        ) : (
          <>
            <h2 className="career-hero-title" id="career-hero-title">
              {t('home.career.title')}
            </h2>
            <p className="career-hero-pitch">{t('modes.career.pitch')}</p>
            <button
              className="button career-hero-primary"
              onClick={onCareer}
              disabled={careerStatus.kind === 'loading'}
            >
              {t('modes.career.start')}
            </button>
          </>
        )}
      </section>
    </main>
  );
}
