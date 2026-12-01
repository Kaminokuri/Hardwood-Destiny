import i18n from '../i18n';

/** Paramètres régionaux de la langue du jeu : « fr-FR » ou « en-US ». */
export function currentLocale(): string {
  return (i18n.resolvedLanguage ?? i18n.language) === 'en' ? 'en-US' : 'fr-FR';
}

export function isEnglish(): boolean {
  return currentLocale() === 'en-US';
}

const cache = new Map<string, Intl.NumberFormat>();

/**
 * Nombre dans la langue du jeu (« 12,4 » ou « 12.4 », « 1 250 » ou « 1,250 »). L'espace fine
 * insécable produite par Intl n'existe pas dans les polices du jeu : remplacée par une espace
 * insécable classique.
 */
export function formatDecimal(value: number, digits: number, minimum = digits): string {
  const key = `${currentLocale()}:${minimum}:${digits}`;
  let format = cache.get(key);
  if (!format) {
    format = new Intl.NumberFormat(currentLocale(), {
      minimumFractionDigits: minimum,
      maximumFractionDigits: digits,
    });
    cache.set(key, format);
  }
  return format.format(value).replace(/\u202f/g, '\u00a0');
}
