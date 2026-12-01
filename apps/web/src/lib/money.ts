import type { Currency } from '@hd/engine';
import { formatDecimal, isEnglish } from './locale';

/** Nombre entier dans la langue du jeu : « 1 250 000 » ou « 1,250,000 ». */
export function formatNumber(value: number): string {
  return formatDecimal(value, 0);
}

/**
 * Montant en dollars ou en euros, dans la langue du jeu : « 1 250 $ » en français, « $1,250 » en
 * anglais (le symbole devant).
 */
export function formatMoney(amount: number, currency: Currency = 'USD'): string {
  const symbol = currency === 'EUR' ? '€' : '$';
  return isEnglish()
    ? `${symbol}${formatNumber(amount)}`
    : `${formatNumber(amount)}\u00a0${symbol}`;
}

/** Variation signée : « +200 $ », « −1 500 € ». */
export function formatMoneyDelta(amount: number, currency: Currency = 'USD'): string {
  return `${amount > 0 ? '+' : amount < 0 ? '−' : ''}${formatMoney(Math.abs(amount), currency)}`;
}
