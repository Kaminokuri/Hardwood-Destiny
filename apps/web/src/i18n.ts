import { DEFAULT_LANGUAGE, resources } from '@hd/content';
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

void i18n.use(initReactI18next).init({
  resources,
  lng: DEFAULT_LANGUAGE,
  fallbackLng: DEFAULT_LANGUAGE,
  defaultNS: 'ui',
  ns: ['ui'],
  interpolation: { escapeValue: false },
});

export default i18n;
