import {
  ageOn,
  seasonStartDate,
  type GameState,
  type OptionView,
  type TurnView as EngineTurnView,
} from '@hd/engine';
import type { TFunction } from 'i18next';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Badge } from '../components/Badge';
import { ChoiceList, type ChoiceOption } from '../components/ChoiceList';
import { ProfileBars } from '../components/ProfileBars';
import { formatMoney } from '../money';
import { useSchoolName } from './useSchoolName';
import { names, teamDisplayName } from '@hd/data';
import { useCollegeName } from './useCollegeName';
import { Scene } from './Scene';
import { useEventText } from './useEventText';

interface TurnViewProps {
  state: GameState;
  view: Extract<EngineTurnView, { kind: 'event' }>;
  onChoose: (optionId: string) => void;
}

export function contextLine(state: GameState, schoolYear: string | undefined, t: TFunction) {
  const date = state.clock.date ?? seasonStartDate(state.clock.season);
  const age = ageOn(state.player.identity.birthDate, date);
  const year = schoolYear ? t(`schoolYears.${schoolYear}`) : '';
  if (state.phase === 'draft') {
    return t('pro.draftContext', { year: state.clock.date?.slice(0, 4) ?? '', age });
  }
  if (state.phase === 'g_league' && state.pro.gLeagueTeamId) {
    const team = teamDisplayName(state.pro.gLeagueTeamId);
    return state.season
      ? t('pro.gLeagueContext', { team, role: t(`roles.${state.season.role}`), age })
      : t('pro.gLeagueContextPreseason', { team, season: state.clock.season, age });
  }
  if (state.phase === 'ncaa' && state.college) {
    const id = state.college.teamId;
    const college = id.startsWith('generic.')
      ? t(`colleges.generic.${id.slice('generic.'.length)}`)
      : (names.colleges[id]?.name ?? id);
    return state.season
      ? t('ncaa.context', { year, college, role: t(`roles.${state.season.role}`), age })
      : t('ncaa.contextPreseason', { year, college, season: state.clock.season, age });
  }
  if (!state.season) return t('game.contextPreseason', { year, season: state.clock.season, age });
  return t('game.context', {
    year,
    level: t(`levels.${state.season.level}`),
    role: t(`roles.${state.season.role}`),
    age,
  });
}

/** Écran « CHOIX n » : bandeau, contexte, scène, narration et options A–D. */
export function TurnView({ state, view, onChoose }: TurnViewProps) {
  const { t } = useTranslation();
  const text = useEventText(state);
  const schoolName = useSchoolName(state);
  const collegeName = useCollegeName();
  const [selected, setSelected] = useState<OptionView['id'] | undefined>();
  const { event } = view;

  // Raccourcis clavier : A-D pour choisir, Entrée pour valider.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const key = e.key.toLowerCase();
      const option = view.options.find((o) => o.id === key && o.available);
      if (option) setSelected(option.id);
      if (e.key === 'Enter' && selected) onChoose(selected);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [view.options, selected, onChoose]);

  return (
    <section className="turn">
      <Badge
        label={t('game.choice', { number: String(view.number).padStart(2, '0') })}
        title={text(`${event.id}.title`)}
      />
      <p className="context-line">{contextLine(state, view.step.schoolYear, t)}</p>
      <Scene
        state={state}
        location={event.scene.location}
        mood={event.scene.mood}
        with={event.scene.with}
      />
      <p className="caption">{text(`${event.id}.text`)}</p>
      <ChoiceList
        value={selected}
        onChange={setSelected}
        options={view.options.map((o): ChoiceOption<OptionView['id']> => {
          if (o.school) {
            return {
              id: o.id,
              prefix: o.id.toUpperCase(),
              title: schoolName(o.school),
              description: [
                t(`schools.types.${o.school.type}`),
                o.school.tuition === 0
                  ? t('schools.free')
                  : o.scholarship
                    ? `${t('schools.scholarship')} (${t('schools.tuition', { amount: o.school.tuition.toLocaleString('fr-FR') })})`
                    : t('schools.tuition', { amount: o.school.tuition.toLocaleString('fr-FR') }),
              ].join(' · '),
              extra: <ProfileBars profile={o.school.profile} />,
              disabled: !o.available,
              badge:
                o.locked === 'tuition'
                  ? t('schools.lockedTuition')
                  : o.locked
                    ? t('schools.locked')
                    : undefined,
              badgeTone: o.locked ? 'risky' : undefined,
            };
          }
          if (o.commit) {
            const college = o.commitTeam ? (names.colleges[o.commitTeam] ?? undefined) : undefined;
            return {
              id: o.id,
              prefix: o.id.toUpperCase(),
              title: college ? collegeName(o.commitTeam) : t(`tiers.${o.commit}`),
              description: college ? `${college.mascot} · ${t(`tiers.${o.commit}`)}` : undefined,
            };
          }
          if (view.event.dynamic === 'transfer_portal') {
            return o.transfer
              ? {
                  id: o.id,
                  prefix: o.id.toUpperCase(),
                  title: collegeName(o.transfer.teamId),
                  description: t(`colleges.tiers.${o.transfer.tier}`),
                  extra: <ProfileBars profile={o.transfer.profile} />,
                }
              : {
                  id: o.id,
                  prefix: o.id.toUpperCase(),
                  title: t('colleges.stay', { college: collegeName(state.college?.teamId) }),
                };
          }
          return {
            id: o.id,
            prefix: o.id.toUpperCase(),
            title: text(`${event.id}.options.${o.id}.label`),
            disabled: !o.available,
            badge: !o.available
              ? t('game.unavailable')
              : o.odds
                ? `🎲 ${t(`game.odds.${o.odds}`)}`
                : undefined,
            badgeTone: o.available ? o.odds : undefined,
            ...(o.cost
              ? {
                  badge: `💰 ${formatMoney(o.cost)}${o.odds ? ` · 🎲 ${t(`game.odds.${o.odds}`)}` : ''}`,
                  badgeTone: state.finances.cash >= o.cost ? undefined : ('risky' as const),
                }
              : {}),
          };
        })}
      />
      <div className="actions">
        <button
          className="button"
          disabled={!selected}
          onClick={() => selected && onChoose(selected)}
        >
          {t('game.confirm')}
        </button>
      </div>
    </section>
  );
}
