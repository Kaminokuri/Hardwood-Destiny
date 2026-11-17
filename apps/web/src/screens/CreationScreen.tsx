import { cityName, hasNationData, nations } from '@hd/data';
import {
  EntourageSchema,
  FamilyBackgroundSchema,
  LifestyleSchema,
  POSITIONS,
  randomSeed,
  rollIdentity,
  type Entourage,
  type FamilyBackground,
  type Lifestyle,
  type PlayerSetup,
  type Position,
} from '@hd/engine';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Badge } from '../components/Badge';
import { ChoiceList } from '../components/ChoiceList';
import { DiceButton } from '../components/DiceButton';
import { Stepper } from '../components/Stepper';
import { flagEmoji } from '../lib/flags';
import { useNationText, useRegionName } from '../hooks/nationText';

interface CreationScreenProps {
  onCancel: () => void;
  onConfirm: (setup: PlayerSetup, seed: string) => void;
}

const STEPS = ['nationality', 'position', 'origin', 'lifestyle', 'entourage', 'recap'] as const;
type Step = (typeof STEPS)[number];

const BACKGROUNDS = FamilyBackgroundSchema.options;
const LIFESTYLES = LifestyleSchema.options;
const ENTOURAGES = EntourageSchema.options;
/**
 * Nations proposées : celles qui sont publiées. En développement, `?nation=FR` ajoute une nation en
 * cours de construction pour la tester (jamais dans le jeu publié).
 */
const preview =
  import.meta.env.DEV && typeof window !== 'undefined'
    ? new URLSearchParams(window.location.search).get('nation')
    : null;
const PLAYABLE = nations
  .filter((n) => n.playable || (preview !== null && n.code === preview && hasNationData(n.code)))
  .map((n) => n.code);
/** Une seule nation jouable : l'étape « Nationalité » n'a pas lieu d'être (rien d'injouable n'est montré). */
const ACTIVE_STEPS: readonly Step[] =
  PLAYABLE.length > 1 ? STEPS : STEPS.filter((s) => s !== 'nationality');

interface Choices {
  nationality: string;
  position?: Position;
  background?: FamilyBackground;
  lifestyle?: Lifestyle;
  entourage?: Entourage;
}

// Le hasard de l'assistant relève de l'interface : le moteur, lui, reste déterministe via la graine.
const pick = <T,>(items: readonly T[]): T => items[Math.floor(Math.random() * items.length)]!;

export function CreationScreen({ onCancel, onConfirm }: CreationScreenProps) {
  const { t } = useTranslation();
  const [step, setStep] = useState(0);
  const [seed, setSeed] = useState(() => randomSeed(Math.random));
  const [nameAttempt, setNameAttempt] = useState(0);
  const [choices, setChoices] = useState<Choices>({ nationality: PLAYABLE[0] ?? 'US' });

  const identity = useMemo(
    () => rollIdentity(choices.nationality, seed, nameAttempt),
    [choices.nationality, seed, nameAttempt],
  );
  const birthCity = cityName(choices.nationality, identity.birthPlace.cityId);
  const regionName = useRegionName();
  const nt = useNationText(choices.nationality);
  const birthRegion = regionName(choices.nationality, identity.birthPlace.region);

  const current: Step = ACTIVE_STEPS[step]!;
  const set = <K extends keyof Choices>(key: K, value: Choices[K]) =>
    setChoices((c) => ({ ...c, [key]: value }));

  const randomize: Record<Step, () => void> = {
    nationality: () => set('nationality', pick(PLAYABLE)),
    position: () => set('position', pick(POSITIONS)),
    origin: () => set('background', pick(BACKGROUNDS)),
    lifestyle: () => set('lifestyle', pick(LIFESTYLES)),
    entourage: () => set('entourage', pick(ENTOURAGES)),
    recap: () => setNameAttempt((n) => n + 1),
  };

  const allRandom = () => {
    setSeed(randomSeed(Math.random));
    setNameAttempt(0);
    setChoices({
      nationality: pick(PLAYABLE),
      position: pick(POSITIONS),
      background: pick(BACKGROUNDS),
      lifestyle: pick(LIFESTYLES),
      entourage: pick(ENTOURAGES),
    });
    setStep(ACTIVE_STEPS.length - 1);
  };

  const complete: Record<Step, boolean> = {
    nationality: PLAYABLE.includes(choices.nationality),
    position: choices.position !== undefined,
    origin: choices.background !== undefined,
    lifestyle: choices.lifestyle !== undefined,
    entourage: choices.entourage !== undefined,
    recap: true,
  };

  const next = () => {
    if (!complete[current]) return;
    if (current !== 'recap') {
      setStep(step + 1);
      return;
    }
    onConfirm(
      {
        nationality: choices.nationality,
        position: choices.position!,
        background: choices.background!,
        lifestyle: choices.lifestyle!,
        entourage: choices.entourage!,
        identity,
      },
      seed,
    );
  };

  return (
    <main className="creation">
      <div className="creation-header">
        <Badge label={t('creation.badge')} title={t(`creation.steps.${current}`)} />
        <DiceButton label={t('creation.allRandom')} onClick={allRandom} />
      </div>
      <Stepper
        steps={ACTIVE_STEPS.map((s) => t(`creation.steps.${s}`))}
        current={step}
        onSelect={setStep}
      />

      <div className="screen-title-row">
        <h2 className="screen-title">{t(`creation.${current}.title`)}</h2>
        {current !== 'recap' && <DiceButton onClick={randomize[current]} />}
      </div>

      <form
        className="panel"
        onSubmit={(event) => {
          event.preventDefault();
          next();
        }}
      >
        {current === 'nationality' && (
          <>
            <ChoiceList
              columns
              value={choices.nationality}
              onChange={(code) => set('nationality', code)}
              options={PLAYABLE.map((code) => ({
                id: code,
                prefix: flagEmoji(code),
                title: t(`geo:countries.${code}`),
              }))}
            />
          </>
        )}

        {current === 'position' && (
          <>
            <p className="notice">{t('creation.position.intro')}</p>
            <ChoiceList
              value={choices.position}
              onChange={(p) => set('position', p)}
              options={POSITIONS.map((p) => ({
                id: p,
                title: `${p} · ${t(`positions.${p}.short`)}`,
                description: t(`positions.${p}.description`),
              }))}
            />
          </>
        )}

        {current === 'origin' && (
          <>
            <div className="reveal">
              <p className="reveal-main">
                {t('creation.origin.birthPlace', { city: birthCity, region: birthRegion })}
              </p>
              <p className="notice">{nt('creation.origin.birthPlaceHint')}</p>
            </div>
            <h3 className="panel-subtitle">{t('creation.origin.background')}</h3>
            <ChoiceList
              value={choices.background}
              onChange={(b) => set('background', b)}
              options={BACKGROUNDS.map((b) => ({
                id: b,
                title: t(`backgrounds.${b}.label`),
                description: t(`backgrounds.${b}.description`),
              }))}
            />
          </>
        )}

        {current === 'lifestyle' && (
          <>
            <p className="notice">{t('creation.lifestyle.intro')}</p>
            <ChoiceList
              value={choices.lifestyle}
              onChange={(l) => set('lifestyle', l)}
              options={LIFESTYLES.map((l) => ({
                id: l,
                title: t(`lifestyles.${l}.label`),
                description: t(`lifestyles.${l}.description`),
              }))}
            />
          </>
        )}

        {current === 'entourage' && (
          <>
            <p className="notice">{t('creation.entourage.intro')}</p>
            <ChoiceList
              value={choices.entourage}
              onChange={(e) => set('entourage', e)}
              options={ENTOURAGES.map((e) => ({
                id: e,
                title: nt(`entourages.${e}.label`),
                description: nt(`entourages.${e}.description`),
              }))}
            />
          </>
        )}

        {current === 'recap' && (
          <div className="recap">
            <div className="recap-name">
              <h3>
                {identity.firstName} <strong>{identity.lastName}</strong>
              </h3>
              <DiceButton label={t('creation.recap.rerollName')} onClick={randomize.recap} />
            </div>
            <p className="notice">
              {flagEmoji(choices.nationality)}{' '}
              {t('creation.recap.born', { city: birthCity, region: birthRegion })} ·{' '}
              {t(`hand.${identity.hand}`)}
            </p>
            <dl className="profile-facts">
              <dt>{t('creation.steps.position')}</dt>
              <dd>
                {choices.position} · {t(`positions.${choices.position}.short`)}
              </dd>
              <dt>{t('creation.steps.origin')}</dt>
              <dd>{t(`backgrounds.${choices.background}.label`)}</dd>
              <dt>{t('creation.steps.lifestyle')}</dt>
              <dd>{t(`lifestyles.${choices.lifestyle}.label`)}</dd>
              <dt>{t('creation.steps.entourage')}</dt>
              <dd>{nt(`entourages.${choices.entourage}.label`)}</dd>
            </dl>
          </div>
        )}

        <div className="actions actions-split">
          <button
            type="button"
            className="button button-ghost"
            onClick={() => (step === 0 ? onCancel() : setStep(step - 1))}
          >
            {step === 0 ? t('creation.cancel') : t('creation.back')}
          </button>
          <button type="submit" className="button" disabled={!complete[current]}>
            {current === 'recap' ? t('creation.start') : t('creation.next')}
          </button>
        </div>
      </form>
    </main>
  );
}
