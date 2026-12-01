import type { Currency } from '@hd/engine';

const usd = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 });

/**
 * Nombre à la française : « 1 250 000 ». L'espace fine insécable produite par Intl n'existe pas
 * dans les polices du jeu : on la remplace par une espace insécable classique.
 */
export function formatNumber(value: number): string {
  return usd.format(value).replace(/\u202f/g, '\u00a0');
}

/** Montant à la française, en dollars ou en euros : « 1 250 $ », « 1 250 € ». */
export function formatMoney(amount: number, currency: Currency = 'USD'): string {
  return `${formatNumber(amount)}\u00a0${currency === 'EUR' ? '€' : '$'}`;
}

/** Variation signée : « +200 $ », « −1 500 € ». */
export function formatMoneyDelta(amount: number, currency: Currency = 'USD'): string {
  return `${amount > 0 ? '+' : amount < 0 ? '−' : ''}${formatMoney(Math.abs(amount), currency)}`;
}
