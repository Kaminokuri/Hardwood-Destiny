import { usStates } from '@hd/data';
import {
  FamilyBackgroundSchema,
  POSITIONS,
  PlayerSetupSchema,
  type FamilyBackground,
  type PlayerSetup,
  type Position,
} from '@hd/engine';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Badge } from '../components/Badge';

interface CreationScreenProps {
  onCancel: () => void;
  onConfirm: (setup: PlayerSetup) => void;
}

const STEPS = ['identity', 'position', 'origins'] as const;
const BACKGROUNDS = FamilyBackgroundSchema.options;
const nameSchema = PlayerSetupSchema.shape.firstName;

export function CreationScreen({ onCancel, onConfirm }: CreationScreenProps) {
  const { t, i18n } = useTranslation();
  const [step, setStep] = useState(0);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [hand, setHand] = useState<PlayerSetup['hand']>('right');
  const [position, setPosition] = useState<Position | undefined>();
  const [homeState, setHomeState] = useState('');
  const [background, setBackground] = useState<FamilyBackground | undefined>();

  const sortedStates = useMemo(
    () =>
      usStates
        .map((s) => ({ code: s.code, name: t(`geo:usStates.${s.code}`) }))
        .sort((a, b) => a.name.localeCompare(b.name, i18n.language)),
    [t, i18n.language],
  );

  const firstNameOk = nameSchema.safeParse(firstName).success;
  const lastNameOk = nameSchema.safeParse(lastName).success;
  const canContinue = [
    firstNameOk && lastNameOk,
    position !== undefined,
    homeState !== '' && background !== undefined,
  ][step];

  const next = () => {
    if (!canContinue) return;
    if (step < STEPS.length - 1) {
      setStep(step + 1);
      return;
    }
    onConfirm({
      firstName,
      lastName,
      hand,
      position: position!,
      homeState,
      background: background!,
    });
  };

  const current = STEPS[step]!;

  return (
    <main className="creation">
      <Badge
        label={t('creation.badge')}
        title={t('creation.step', { current: step + 1, total: STEPS.length })}
      />
      <h2 className="screen-title">{t(`creation.${current}.title`)}</h2>

      <form
        className="panel"
        onSubmit={(event) => {
          event.preventDefault();
          next();
        }}
      >
        {current === 'identity' && (
          <>
            <label className="field">
              <span>{t('creation.identity.firstName')}</span>
              <input
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                maxLength={20}
                autoComplete="off"
                autoFocus
                aria-invalid={firstName !== '' && !firstNameOk}
              />
            </label>
            <label className="field">
              <span>{t('creation.identity.lastName')}</span>
              <input
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                maxLength={20}
                autoComplete="off"
                aria-invalid={lastName !== '' && !lastNameOk}
              />
            </label>
            {((firstName !== '' && !firstNameOk) || (lastName !== '' && !lastNameOk)) && (
              <p className="field-error">{t('creation.identity.invalidName')}</p>
            )}
            <fieldset className="field">
              <legend>{t('creation.identity.hand')}</legend>
              <div className="segmented">
                {(['right', 'left'] as const).map((h) => (
                  <button
                    type="button"
                    key={h}
                    className={hand === h ? 'is-selected' : ''}
                    aria-pressed={hand === h}
                    onClick={() => setHand(h)}
                  >
                    {t(`hand.${h}`)}
                  </button>
                ))}
              </div>
            </fieldset>
          </>
        )}

        {current === 'position' && (
          <>
            <p className="notice">{t('creation.position.intro')}</p>
            <div className="choices">
              {POSITIONS.map((p, index) => (
                <button
                  type="button"
                  key={p}
                  className={`choice ${position === p ? 'is-selected' : ''}`}
                  aria-pressed={position === p}
                  onClick={() => setPosition(p)}
                >
                  <span className="choice-key">{String.fromCharCode(65 + index)}</span>
                  <span className="choice-body">
                    <strong>
                      {p} · {t(`positions.${p}.short`)}
                    </strong>
                    <span>{t(`positions.${p}.description`)}</span>
                  </span>
                </button>
              ))}
            </div>
          </>
        )}

        {current === 'origins' && (
          <>
            <label className="field">
              <span>{t('creation.origins.homeState')}</span>
              <select value={homeState} onChange={(e) => setHomeState(e.target.value)}>
                <option value="" disabled>
                  —
                </option>
                {sortedStates.map((s) => (
                  <option key={s.code} value={s.code}>
                    {s.name}
                  </option>
                ))}
              </select>
              <small>{t('creation.origins.homeStateHint')}</small>
            </label>
            <fieldset className="field">
              <legend>{t('creation.origins.background')}</legend>
              <div className="choices">
                {BACKGROUNDS.map((b, index) => (
                  <button
                    type="button"
                    key={b}
                    className={`choice ${background === b ? 'is-selected' : ''}`}
                    aria-pressed={background === b}
                    onClick={() => setBackground(b)}
                  >
                    <span className="choice-key">{String.fromCharCode(65 + index)}</span>
                    <span className="choice-body">
                      <strong>{t(`backgrounds.${b}.label`)}</strong>
                      <span>{t(`backgrounds.${b}.description`)}</span>
                    </span>
                  </button>
                ))}
              </div>
            </fieldset>
          </>
        )}

        <div className="actions actions-split">
          <button
            type="button"
            className="button button-ghost"
            onClick={() => (step === 0 ? onCancel() : setStep(step - 1))}
          >
            {step === 0 ? t('creation.cancel') : t('creation.back')}
          </button>
          <button type="submit" className="button" disabled={!canContinue}>
            {step === STEPS.length - 1 ? t('creation.start') : t('creation.next')}
          </button>
        </div>
      </form>
    </main>
  );
}
