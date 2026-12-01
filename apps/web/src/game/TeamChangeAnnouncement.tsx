import type { GameState, TeamChange } from '@hd/engine';
import { useTranslation } from 'react-i18next';
import { TeamLogo } from '../components/TeamLogo';
import { formatMoney } from '../lib/money';
import { useCollegeName } from '../hooks/useCollegeName';
import { useQuietFocus } from '../hooks/useQuietFocus';
import { useSchoolName } from '../hooks/useSchoolName';
import { useTeamName } from '../hooks/useTeamName';

const ICON: Record<TeamChange['kind'], string> = {
  trade: '🔁',
  signed: '✍️',
  nba: '🏀',
  g_league: '🏀',
  europe: '✈️',
  club: '🧳',
  loan: '⏱️',
  loan_return: '🏠',
  college: '🎓',
  college_transfer: '🎓',
  school: '🏫',
};

/** Nom d'une équipe, quel que soit son type (NBA, club européen, université, lycée). */
export function useAnyTeamName(state: GameState) {
  const teamName = useTeamName(state);
  const collegeName = useCollegeName();
  const schoolName = useSchoolName(state);
  return (change: Pick<TeamChange, 'school'>, id: string | undefined): string => {
    if (!id) return '';
    if (change.school && change.school.id === id) return schoolName(change.school);
    // Lycée local quitté : son nom dépend de l'objet lycée, qui n'est plus disponible.
    if (id.startsWith('local.')) return '';
    if (id.startsWith('generic.')) return collegeName(id);
    return teamName(id);
  };
}

/**
 * Annonce plein écran d'un changement d'équipe : transfert, signature, arrivée en NBA, départ
 * pour l'Europe, nouveau club ou nouvelle université. Logo, nom, contexte et rôle attendu.
 */
export function TeamChangeAnnouncement({
  state,
  change,
  onClose,
}: {
  state: GameState;
  change: TeamChange;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const name = useAnyTeamName(state);
  const closeRef = useQuietFocus<HTMLButtonElement>();
  const to = name(change, change.to);
  const from = name({}, change.from);

  return (
    <div className="celebration team-change" role="dialog" aria-modal="true" aria-label={to}>
      <div className="celebration-card team-change-card">
        <div className="team-change-icon" aria-hidden="true">
          {ICON[change.kind]}
        </div>
        <p className="celebration-kicker">{t(`teamChange.titles.${change.kind}`)}</p>
        <TeamLogo id={change.to} label={to} size="lg" />
        <h2 className="celebration-title">{to}</h2>
        {from && <p className="team-change-from">{t('teamChange.from', { team: from })}</p>}
        {change.reason && (
          <p className="team-change-line">{t(`teamChange.reasons.${change.reason}`)}</p>
        )}
        {change.counterpart && (
          <p className="team-change-line">
            {t('teamChange.counterpart', {
              name: `${change.counterpart.firstName} ${change.counterpart.lastName}`,
            })}
          </p>
        )}
        {change.contract && (
          <p className="team-change-line">
            {t('teamChange.contract', {
              amount: formatMoney(change.contract.salary, change.contract.currency),
              count: change.contract.years,
            })}
          </p>
        )}
        {change.role && (
          <p className="team-change-role">
            {t('teamChange.role', { role: t(`roles.${change.role}`) })}
          </p>
        )}
        <button className="button" onClick={onClose} ref={closeRef}>
          {t('teamChange.continue')}
        </button>
      </div>
    </div>
  );
}
