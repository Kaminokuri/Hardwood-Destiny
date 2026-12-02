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
import { CAST_COLORS, JERSEY_COLORS } from '../theme/cast';
import { PageHeader } from '../components/PageHeader';
import { EMOJI, SHOP_EMOJI } from '../lib/emoji';

function ShopTitle({ emoji, children }: { emoji: string; children: string }) {
  return (
    <h3 className="panel-subtitle shop-section-title">
      <span className="section-emoji" aria-hidden="true">
        {emoji}
      </span>
      {children}
    </h3>
  );
}

interface ShopScreenProps {
  profile: Profile;
  onBuy: (item: ShopItemId) => void;
  onTogglePerk: (perk: PerkId) => void;
  onWear: (jersey: JerseyId | undefined) => void;
  onBack: () => void;
}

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
      <PageHeader emoji={EMOJI.shop} title={t('shop.title')} onBack={onBack} />
      <section className="panel page-summary shop-summary">
        <p className="shop-tokens">
          <span aria-hidden="true">{EMOJI.tokens}</span>{' '}
          {t('shop.tokens', { count: profile.tokens })}
        </p>
        <p className="notice">{t('shop.intro')}</p>
      </section>

      <section className="panel">
        <ShopTitle emoji={EMOJI.perks}>{t('shop.perksTitle')}</ShopTitle>
        <p className="notice">
          {t('shop.perksNote', { count: profile.equippedPerks.length, max: MAX_EQUIPPED_PERKS })}
        </p>
        <div className="shop-grid">
          {PERKS.map((perk) => {
            const equipped = profile.equippedPerks.includes(perk);
            return (
              <article key={perk} className={`shop-item ${equipped ? 'is-equipped' : ''}`}>
                <span className="shop-icon" aria-hidden="true">
                  {SHOP_EMOJI[perk]}
                </span>
                <div>
                  <strong>{t(`shop.items.${perk}.name`)}</strong>
                  <small>{t(`shop.items.${perk}.description`)}</small>
                </div>
                <span className="shop-price">{t('shop.tokens', { count: priceOf(perk) })}</span>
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
        <ShopTitle emoji={EMOJI.jerseys}>{t('shop.jerseysTitle')}</ShopTitle>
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
                <span
                  className="shop-jersey-swatch"
                  style={{ background: colors.jersey, borderColor: colors.trim }}
                  aria-hidden
                />
                <strong>{t(`shop.items.${jersey ?? 'jersey_default'}.name`)}</strong>
                {jersey && !owns(jersey) ? (
                  <>
                    <span className="shop-price">
                      {t('shop.tokens', { count: priceOf(jersey) })}
                    </span>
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
        <ShopTitle emoji={EMOJI.upgrades}>{t('shop.upgradesTitle')}</ShopTitle>
        <article className="shop-item">
          <span className="shop-icon" aria-hidden="true">
            {SHOP_EMOJI.streak_joker}
          </span>
          <div>
            <strong>{t('shop.items.streak_joker.name')}</strong>
            <small>
              {t('shop.items.streak_joker.description')} ·{' '}
              {t('shop.jokerStock', { count: profile.streak.jokers, max: MAX_STREAK_JOKERS })}
            </small>
          </div>
          <span className="shop-price">{t('shop.tokens', { count: priceOf('streak_joker') })}</span>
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
