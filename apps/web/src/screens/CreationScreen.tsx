import { cityName, hasNationData, nations } from '@hd/data';
import {
  AdolescenceSchema,
  DREAMS,
  EntourageSchema,
  FAMILY_TARGET,
  OriginSchema,
  POSITIONS,
  Rng,
  SUMMARY_IDS,
  dreamChoices,
  homeCurrency,
  originPreview,
  randomSeed,
  rollIdentity,
  type Adolescence,
  type Dream,
  type Entourage,
  type Origin,
  type PlayerSetup,
  type Position,
} from '@hd/engine';
import { useLayoutEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { DiceButton } from '../components/DiceButton';
import { OptionCards } from '../components/OptionCards';
import { Stepper } from '../components/Stepper';
import { useNationText, useRegionName } from '../hooks/nationText';
import { flagEmoji } from '../lib/flags';
import { formatMoney } from '../lib/money';

interface CreationScreenProps {
  onCancel: () => void;
  onConfirm: (setup: PlayerSetup, seed: string) => void;
}

const STEPS = [
  'nationality',
  'position',
  'origin',
  'adolescence',
  'entourage',
  'dream',
  'recap',
] as const;
type Step = (typeof STEPS)[number];

const ORIGINS = OriginSchema.options;
const ADOLESCENCES = AdolescenceSchema.options;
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
  origin?: Origin;
  adolescence?: Adolescence;
  entourage?: Entourage;
  dream?: Dream;
}

// Le hasard de l'assistant relève de l'interface : le moteur, lui, reste déterministe via la graine.
const pick = <T,>(items: readonly T[]): T => items[Math.floor(Math.random() * items.length)]!;

/**
 * Création du joueur : une étape par écran, de grandes cartes à choisir (le choix fait passer à
 * l'étape suivante), un dé par étape et un tirage complet.
 */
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
  // Six rêves proposés, tirés selon la nation (les mêmes tant que la graine ne change pas).
  const dreams = useMemo(
    () => dreamChoices(choices.nationality, Rng.fromSeed(`${seed}:dreams`)),
    [choices.nationality, seed],
  );
  const birthCity = cityName(choices.nationality, identity.birthPlace.cityId);
  const regionName = useRegionName();
  const nt = useNationText(choices.nationality);
  const birthRegion = regionName(choices.nationality, identity.birthPlace.region);
  const currency = homeCurrency(choices.nationality);

  // Chaque étape commence en haut de l'écran (sur téléphone, le choix est souvent tout en bas).
  useLayoutEffect(() => {
    window.scrollTo({ top: 0 });
  }, [step]);

  const current: Step = ACTIVE_STEPS[step]!;
  const last = ACTIVE_STEPS.length - 1;
  const set = <K extends keyof Choices>(key: K, value: Choices[K]) =>
    setChoices((c) => ({ ...c, [key]: value }));
  /** Choisir une carte : l'étape est faite, on passe à la suivante. */
  const choose = <K extends keyof Choices>(key: K, value: Choices[K]) => {
    set(key, value);
    setStep((s) => Math.min(s + 1, last));
  };

  const randomize: Record<Step, () => void> = {
    nationality: () => set('nationality', pick(PLAYABLE)),
    position: () => set('position', pick(POSITIONS)),
    origin: () => set('origin', pick(ORIGINS)),
    adolescence: () => set('adolescence', pick(ADOLESCENCES)),
    entourage: () => set('entourage', pick(ENTOURAGES)),
    dream: () => set('dream', pick(dreams)),
    recap: () => setNameAttempt((n) => n + 1),
  };

  const allRandom = () => {
    const nextSeed = randomSeed(Math.random);
    const nationality = pick(PLAYABLE);
    setSeed(nextSeed);
    setNameAttempt(0);
    setChoices({
      nationality,
      position: pick(POSITIONS),
      origin: pick(ORIGINS),
      adolescence: pick(ADOLESCENCES),
      entourage: pick(ENTOURAGES),
      dream: pick(dreamChoices(nationality, Rng.fromSeed(`${nextSeed}:dreams`))),
    });
    setStep(last);
  };

  const complete =
    choices.position !== undefined &&
    choices.origin !== undefined &&
    choices.adolescence !== undefined &&
    choices.entourage !== undefined &&
    choices.dream !== undefined &&
    dreams.includes(choices.dream);

  const start = () => {
    if (!complete) return;
    onConfirm(
      {
        nationality: choices.nationality,
        position: choices.position!,
        origin: choices.origin!,
        adolescence: choices.adolescence!,
        entourage: choices.entourage!,
        dream: choices.dream!,
        identity,
      },
      seed,
    );
  };

  const summaryLine = (origin: Origin) => {
    const values = originPreview(choices.position ?? 'SF', origin);
    return [...SUMMARY_IDS, 'reputation' as const]
      .map((id) => `${t(`creation.summary.${id}`)} ${values[id]}`)
      .join(' · ');
  };

  return (
    <main className="creation">
      <div className="creation-top">
        <button
          type="button"
          className="button button-ghost creation-back"
          onClick={() => (step === 0 ? onCancel() : setStep(step - 1))}
        >
          ← {step === 0 ? t('creation.cancel') : t('creation.back')}
        </button>
        <DiceButton label={t('creation.allRandom')} onClick={allRandom} />
      </div>
      <Stepper
        steps={ACTIVE_STEPS.map((s) => t(`creation.steps.${s}`))}
        current={step}
        onSelect={setStep}
      />

      <header className="creation-heading">
        <div className="creation-title-row">
          <h2 className="screen-title">{t(`creation.${current}.title`)}</h2>
          {current !== 'recap' && <DiceButton onClick={randomize[current]} />}
        </div>
        <p className="creation-subtitle">{t(`creation.${current}.subtitle`)}</p>
      </header>

      {current === 'nationality' && (
        <OptionCards
          compact
          value={choices.nationality}
          onPick={(code) => choose('nationality', code)}
          options={PLAYABLE.map((code) => ({
            id: code,
            symbol: flagEmoji(code),
            title: t(`geo:countries.${code}`),
          }))}
        />
      )}

      {current === 'position' && (
        <OptionCards
          value={choices.position}
          onPick={(p) => choose('position', p)}
          options={POSITIONS.map((p) => ({
            id: p,
            title: `${p} · ${t(`positions.${p}.short`)}`,
            description: t(`positions.${p}.description`),
          }))}
        />
      )}

      {current === 'origin' && (
        <>
          <p className="creation-reveal">
            {flagEmoji(choices.nationality)}{' '}
            {t('creation.origin.birthPlace', { city: birthCity, region: birthRegion })}
          </p>
          <OptionCards
            value={choices.origin}
            onPick={(o) => choose('origin', o)}
            options={ORIGINS.map((o) => ({
              id: o,
              title: t(`origins.${o}.label`),
              description: t(`origins.${o}.description`),
              footer: summaryLine(o),
            }))}
          />
        </>
      )}

      {current === 'adolescence' && (
        <OptionCards
          value={choices.adolescence}
          onPick={(a) => choose('adolescence', a)}
          options={ADOLESCENCES.map((a) => ({
            id: a,
            title: t(`adolescences.${a}.label`),
            description: t(`adolescences.${a}.description`),
          }))}
        />
      )}

      {current === 'entourage' && (
        <OptionCards
          value={choices.entourage}
          onPick={(e) => choose('entourage', e)}
          options={ENTOURAGES.map((e) => ({
            id: e,
            title: nt(`entourages.${e}.label`),
            description: nt(`entourages.${e}.description`),
          }))}
        />
      )}

      {current === 'dream' && (
        <OptionCards
          value={choices.dream}
          onPick={(d) => choose('dream', d)}
          options={dreams.map((d) => ({
            id: d,
            title:
              d === 'national_team' || d === 'national_medal'
                ? `${flagEmoji(choices.nationality)} ${t(`dreams.${d}.label`)}`
                : t(`dreams.${d}.label`),
            description: t(`dreams.${d}.description`),
            ...(d === 'family'
              ? {
                  note: t('creation.dream.target', {
                    amount: formatMoney(FAMILY_TARGET, currency),
                  }),
                }
              : {}),
            footer: t('creation.dream.stake', { points: DREAMS[d].stake }),
          }))}
        />
      )}

      {current === 'recap' && (
        <section className="panel recap">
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
            <dd>{t(`origins.${choices.origin}.label`)}</dd>
            <dt>{t('creation.steps.adolescence')}</dt>
            <dd>{t(`adolescences.${choices.adolescence}.label`)}</dd>
            <dt>{t('creation.steps.entourage')}</dt>
            <dd>{nt(`entourages.${choices.entourage}.label`)}</dd>
            <dt>{t('creation.steps.dream')}</dt>
            <dd>
              {t(`dreams.${choices.dream}.label`)} ·{' '}
              {choices.dream && t('creation.dream.stake', { points: DREAMS[choices.dream].stake })}
            </dd>
          </dl>
          <div className="actions">
            <button type="button" className="button" disabled={!complete} onClick={start}>
              {t('creation.start')}
            </button>
          </div>
        </section>
      )}
    </main>
  );
}
