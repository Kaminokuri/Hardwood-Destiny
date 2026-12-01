import type { GameState, OptionView, TurnView } from '@hd/engine';
import { useTranslation } from 'react-i18next';
import { OptionCards, type OptionCard } from '../components/OptionCards';
import { TeamLogo } from '../components/TeamLogo';
import { useClubName } from '../hooks/useClubName';
import { useSchoolName } from '../hooks/useSchoolName';
import { formatNumber } from '../lib/money';

type EventView = Extract<TurnView, { kind: 'event' }>;

/** Premier choix d'une carrière (lycée ou club des 14 ans) : présenté comme la fin de la création. */
export function isScouting(view: TurnView): view is EventView {
  return (
    view.kind === 'event' &&
    view.number === 1 &&
    (view.event.dynamic === 'school_choice' || view.event.dynamic === 'youth_club_choice')
  );
}

const PROFILE_KEYS = ['coaching', 'exposure', 'level', 'depth'] as const;

/**
 * « Les recruteurs t'ont repéré » : dernière étape de la création. Chaque offre est une grande carte
 * (niveau, nom, ce que le choix représente) ; un grand programme peut créer la surprise.
 */
export function ScoutingView({
  state,
  view,
  onChoose,
  onHome,
}: {
  state: GameState;
  view: EventView;
  onChoose: (id: OptionView['id']) => void;
  onHome: () => void;
}) {
  const { t } = useTranslation();
  const schoolName = useSchoolName(state);
  const clubName = useClubName();
  const surprise = <span className="option-card-surprise">{t('scouting.surprise')}</span>;

  const card = (o: OptionView): OptionCard<OptionView['id']> | undefined => {
    if (o.school) {
      const s = o.school;
      const values = PROFILE_KEYS.map((k) => `${t(`schools.profile.${k}`)} ${s.profile[k]}`).join(
        ' · ',
      );
      const cost =
        s.tuition === 0
          ? t('schools.free')
          : o.scholarship
            ? `${t('schools.scholarship')} (${t('schools.tuition', { amount: formatNumber(s.tuition) })})`
            : t('schools.tuition', { amount: formatNumber(s.tuition) });
      return {
        id: o.id,
        tag: t(`scouting.tags.${s.type}`),
        title: schoolName(s),
        description: o.surprise ? surprise : t(`scouting.pitch.${s.type}`),
        note: o.locked
          ? t(o.locked === 'tuition' ? 'schools.lockedTuition' : 'schools.locked')
          : cost,
        footer: values,
        disabled: !o.available,
        highlight: !!o.surprise,
      };
    }
    if (o.youthClub) {
      const c = o.youthClub;
      return {
        id: o.id,
        tag: t(`scouting.tags.${c.kind}`),
        icon: <TeamLogo id={c.clubId} label={clubName(c.clubId)} size="sm" />,
        title: c.kind === 'pole' ? t('formation.kinds.pole') : clubName(c.clubId),
        description: c.surprise ? surprise : t(`scouting.pitch.${c.kind}`),
        note: o.available ? t(`formation.details.${c.kind}`) : t('formation.locked'),
        disabled: !o.available,
        highlight: !!c.surprise,
      };
    }
    return undefined;
  };

  return (
    <main className="creation">
      <div className="creation-top">
        <button type="button" className="button button-ghost creation-back" onClick={onHome}>
          ← {t('modes.menu')}
        </button>
      </div>
      <header className="creation-heading">
        <h2 className="screen-title">{t('scouting.title')}</h2>
        <p className="creation-subtitle">{t('scouting.subtitle')}</p>
      </header>
      <OptionCards
        value={undefined}
        onPick={onChoose}
        options={view.options.flatMap((o) => {
          const c = card(o);
          return c ? [c] : [];
        })}
      />
    </main>
  );
}
