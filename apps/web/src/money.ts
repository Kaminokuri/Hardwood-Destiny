const usd = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 });

/** Montant en dollars, à la française : « 1 250 $ ». */
export function formatMoney(amount: number): string {
  return `${usd.format(amount)}\u00a0$`;
}

/** Variation signée : « +200 $ », « −1 500 $ ». */
export function formatMoneyDelta(amount: number): string {
  return `${amount > 0 ? '+' : amount < 0 ? '−' : ''}${formatMoney(Math.abs(amount))}`;
}
