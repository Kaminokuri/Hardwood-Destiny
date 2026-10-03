import {
  JERSEYS,
  MAX_EQUIPPED_PERKS,
  MAX_STREAK_JOKERS,
  PERKS,
  priceOf,
  type JerseyId,
  type PerkId,
  type Profile,
  type ShopItemId,
} from '@hd/engine';
import { useTranslation } from 'react-i18next';
import { PlayerFigure } from '../components/PlayerFigure';
import { CAST_COLORS, JERSEY_COLORS } from '../theme/cast';

interface ShopScreenProps {
  profile: Profile;
  onBuy: (item: ShopItemId) => void;
  onTogglePerk: (perk: PerkId) => void;
  onWear: (jersey: JerseyId | undefined) => void;
  onBack: () => void;
}

const PERK_ICONS: Record<PerkId, string> = {
  scouted: '📣',
  silver_spoon: '💰',
  early_talent: '🎓',
  hidden_gem: '💎',
  iron_body: '🦾',
  born_leader: '🗣️',
  workhorse: '🏋️',
};

/** Boutique : avantages de carrière, maillots, jokers de série. */
export function ShopScreen({ profile, onBuy, onTogglePerk, onWear, onBack }: ShopScreenProps) {
  const { t } = useTranslation();
  const owns = (item: string) => profile.owned.includes(item);
  const buyButton = (item: ShopItemId) => (
    <button
      className="button shop-buy"
      disabled={profile.tokens < priceOf(item)}
      onClick={() => onBuy(item)}
    >
      {t('shop.unlock')}
    </button>
  );

  return (
    <main className="badges-screen shop-screen">
      <button className="button button-ghost back-button" onClick={onBack}>
        ← {t('home.back')}
      </button>
      <h2 className="screen-title">{t('shop.title')}</h2>
      <p className="shop-tokens">🪙 {t('shop.tokens', { count: profile.tokens })}</p>
      <p className="notice">{t('shop.intro')}</p>

      <section className="panel">
        <h3 className="panel-subtitle">{t('shop.perksTitle')}</h3>
        <p className="notice">
          {t('shop.perksNote', { count: profile.equippedPerks.length, max: MAX_EQUIPPED_PERKS })}
        </p>
        <div className="shop-grid">
          {PERKS.map((perk) => {
            const equipped = profile.equippedPerks.includes(perk);
            return (
              <article key={perk} className={`shop-item ${equipped ? 'is-equipped' : ''}`}>
                <span className="shop-icon" aria-hidden>
                  {PERK_ICONS[perk]}
                </span>
                <div>
                  <strong>{t(`shop.items.${perk}.name`)}</strong>
                  <small>{t(`shop.items.${perk}.description`)}</small>
                </div>
                <span className="shop-price">🪙 {priceOf(perk)}</span>
                {owns(perk) ? (
                  <button
                    className={`button ${equipped ? '' : 'button-ghost'} shop-buy`}
                    disabled={!equipped && profile.equippedPerks.length >= MAX_EQUIPPED_PERKS}
                    onClick={() => onTogglePerk(perk)}
                  >
                    {t(equipped ? 'shop.unequip' : 'shop.equip')}
                  </button>
                ) : (
                  buyButton(perk)
                )}
              </article>
            );
          })}
        </div>
      </section>

      <section className="panel">
        <h3 className="panel-subtitle">{t('shop.jerseysTitle')}</h3>
        <p className="notice">{t('shop.jerseysNote')}</p>
        <div className="shop-grid shop-jerseys">
          {[undefined, ...JERSEYS].map((jersey) => {
            const colors = jersey ? JERSEY_COLORS[jersey]! : CAST_COLORS.player;
            const worn = profile.jersey === jersey;
            return (
              <article
                key={jersey ?? 'default'}
                className={`shop-item ${worn ? 'is-equipped' : ''}`}
              >
                <div className="shop-jersey-figure">
                  <PlayerFigure
                    heightCm={198}
                    weightKg={95}
                    jerseyColor={colors.jersey}
                    trimColor={colors.trim}
                  />
                </div>
                <strong>{t(`shop.items.${jersey ?? 'jersey_default'}.name`)}</strong>
                {jersey && !owns(jersey) ? (
                  <>
                    <span className="shop-price">🪙 {priceOf(jersey)}</span>
                    {buyButton(jersey)}
                  </>
                ) : (
                  <button
                    className={`button ${worn ? '' : 'button-ghost'} shop-buy`}
                    disabled={worn}
                    onClick={() => onWear(jersey)}
                  >
                    {t(worn ? 'shop.worn' : 'shop.wear')}
                  </button>
                )}
              </article>
            );
          })}
        </div>
      </section>

      <section className="panel">
        <h3 className="panel-subtitle">{t('shop.upgradesTitle')}</h3>
        <article className="shop-item">
          <span className="shop-icon" aria-hidden>
            🧊
          </span>
          <div>
            <strong>{t('shop.items.streak_joker.name')}</strong>
            <small>
              {t('shop.items.streak_joker.description')} ·{' '}
              {t('shop.jokerStock', { count: profile.streak.jokers, max: MAX_STREAK_JOKERS })}
            </small>
          </div>
          <span className="shop-price">🪙 {priceOf('streak_joker')}</span>
          <button
            className="button shop-buy"
            disabled={
              profile.tokens < priceOf('streak_joker') || profile.streak.jokers >= MAX_STREAK_JOKERS
            }
            onClick={() => onBuy('streak_joker')}
          >
            {t('shop.buy')}
          </button>
        </article>
      </section>
    </main>
  );
}
