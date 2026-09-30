import type { School } from '@hd/engine';
import { useTranslation } from 'react-i18next';

const KEYS = ['coaching', 'exposure', 'level', 'depth'] as const;

/** Les 4 notes d'un programme : encadrement, exposition, niveau, concurrence. */
export function ProfileBars({ profile }: { profile: School['profile'] }) {
  const { t } = useTranslation();
  return (
    <span className="program-bars">
      {KEYS.map((key) => (
        <span key={key} className="program-bar">
          <span className="program-bar-label">{t(`schools.profile.${key}`)}</span>
          <span className="program-bar-track" aria-hidden="true">
            <span className="program-bar-fill" style={{ width: `${profile[key]}%` }} />
          </span>
          <span className="program-bar-value">{profile[key]}</span>
        </span>
      ))}
    </span>
  );
}
