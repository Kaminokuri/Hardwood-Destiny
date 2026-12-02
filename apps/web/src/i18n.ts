import { DEFAULT_LANGUAGE, resources } from '@hd/content';
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { initialLanguage } from './lib/language';

void i18n.use(initReactI18next).init({
  resources,
  lng: initialLanguage(),
  fallbackLng: DEFAULT_LANGUAGE,
  defaultNS: 'ui',
  ns: Object.keys(resources[DEFAULT_LANGUAGE]),
  interpolation: { escapeValue: false },
});

export default i18n;

// La langue de la page suit celle du jeu (lecteurs d'écran, césure, traduction du navigateur).
if (typeof document !== 'undefined') document.documentElement.lang = i18n.language;
