import locales from '../generated/locales.json';

export const DEFAULT_LANGUAGE = 'fr';

/** Ressources de traduction, au format i18next : { langue: { espaceDeNoms: { clé: texte } } }. */
export const resources = locales;

export type Language = keyof typeof locales;
export const languages = Object.keys(locales) as Language[];
