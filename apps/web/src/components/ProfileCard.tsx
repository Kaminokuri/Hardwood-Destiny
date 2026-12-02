import { cityName } from '@hd/data';
import {
  ATTRIBUTE_GROUPS,
  DREAMS,
  ageOn,
  overallRating,
  seasonStartDate,
  storyTurn,
  type AttributeGroup,
  type GameState,
} from '@hd/engine';
import { useTranslation } from 'react-i18next';
import { useNationText, useRegionName } from '../hooks/nationText';
import {
  formatHeight,
  formatHeightImperial,
  formatHeightShort,
  formatWeightImperial,
} from '../lib/format';
import { AttributeBar } from './AttributeBar';
import { Badge } from './Badge';

interface ProfileCardProps {
  state: GameState;
}

/** Fiche « PROFIL DE DÉPART » façon vidéo de référence : « 14 ANS 1M78 70 KG ». */
export function ProfileCard({ state }: ProfileCardProps) {
  const { t } = useTranslation();
  const regionName = useRegionName();
  const { player, clock } = state;
  const { identity, body, attributes } = player;
  const nt = useNationText(identity.nationality);
  const position = player.position.primary;
  const age = ageOn(identity.birthDate, clock.date ?? seasonStartDate(clock.season));
  const badge = storyTurn(state) === 0 ? t('profile.badge') : t('profile.badgeCurrent');

  return (
    <section className="profile">
      <Badge label={badge} title={clock.season} />

      <div className="profile-hero">
        <div className="profile-id">
          <p className="profile-headline">
            <span>{t('profile.age', { age })}</span>
            <span className="profile-highlight">{formatHeightShort(body.heightCm)}</span>
            <span>{Math.round(body.weightKg)} KG</span>
          </p>
          <h2 className="profile-name">
            {identity.firstName} <strong>{identity.lastName}</strong>
          </h2>
          <div className="profile-overall">
            <span className="profile-overall-value">{overallRating(attributes, position)}</span>
            <span className="profile-overall-label">{t('profile.overall')}</span>
          </div>
          <dl className="profile-facts">
            <dt>{t('profile.position')}</dt>
            <dd>
              {position} · {t(`positions.${position}.short`)}
            </dd>
            <dt>{t('profile.body')}</dt>
            <dd>
              {formatHeight(body.heightCm)} ({formatHeightImperial(body.heightCm)}) ·{' '}
              {Math.round(body.weightKg)} kg ({formatWeightImperial(body.weightKg)})
            </dd>
            <dt>{t('profile.wingspan')}</dt>
            <dd>{formatHeight(body.wingspanCm)}</dd>
            <dt>{t('profile.standingReach')}</dt>
            <dd>{formatHeight(body.standingReachCm)}</dd>
            <dt>{t('profile.birthPlace')}</dt>
            <dd>
              {cityName(identity.nationality, identity.birthPlace.cityId)},{' '}
              {regionName(identity.nationality, identity.birthPlace.region)}
            </dd>
            <dt>{t('profile.origin')}</dt>
            <dd>{t(`origins.${identity.origin}.label`)}</dd>
            <dt>{t('profile.adolescence')}</dt>
            <dd>{t(`adolescences.${identity.adolescence}.label`)}</dd>
            <dt>{t('profile.entourage')}</dt>
            <dd>{nt(`entourages.${identity.entourage}.label`)}</dd>
            {identity.dream && (
              <>
                <dt>{t('profile.dream')}</dt>
                <dd>
                  {t(`dreams.${identity.dream}.label`)} ·{' '}
                  {t('creation.dream.stake', { points: DREAMS[identity.dream].stake })}
                </dd>
              </>
            )}
            <dt>{t('profile.hand')}</dt>
            <dd>{t(`hand.${identity.hand}`)}</dd>
          </dl>
        </div>
      </div>

      <div className="profile-attributes">
        {(Object.keys(ATTRIBUTE_GROUPS) as AttributeGroup[]).map((group) => (
          <div key={group} className="attr-group">
            <h3>{t(`attributeGroups.${group}`)}</h3>
            {ATTRIBUTE_GROUPS[group].map((id) => (
              <AttributeBar key={id} label={t(`attributes.${id}`)} value={attributes[id]} />
            ))}
          </div>
        ))}
      </div>
    </section>
  );
}
