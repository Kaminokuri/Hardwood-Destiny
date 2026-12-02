import { DEFAULT_LANGUAGE, PUBLISHED_LANGUAGES } from '@hd/content';

const STORAGE_KEY = 'hd-language';

/** Langue de départ : celle choisie la dernière fois, sinon celle du navigateur si elle est proposée. */
export function initialLanguage(): string {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved && PUBLISHED_LANGUAGES.includes(saved)) return saved;
  } catch {
    // Stockage indisponible (navigation privée) : on se rabat sur le navigateur.
  }
  const browser = typeof navigator !== 'undefined' ? navigator.language.slice(0, 2) : '';
  return PUBLISHED_LANGUAGES.includes(browser) ? browser : DEFAULT_LANGUAGE;
}

/** Retient la langue choisie (pour la prochaine visite) et l'annonce au navigateur. */
export function rememberLanguage(language: string): void {
  try {
    localStorage.setItem(STORAGE_KEY, language);
  } catch {
    // Sans stockage, le choix vaut pour la visite en cours.
  }
  if (typeof document !== 'undefined') document.documentElement.lang = language;
}
