import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import en from './locales/en.json';
import fr from './locales/fr.json';
import rw from './locales/rw.json';

// The SRS is inconsistent about which languages are required: section 2.5
// asks for English and Kinyarwanda, NFR7 asks for English and French. All
// three are shipped here so either reading is satisfied. See README.
export const SUPPORTED_LANGUAGES = [
  { code: 'en', label: 'English', apiLocale: 'EN' },
  { code: 'fr', label: 'Français', apiLocale: 'FR' },
  { code: 'rw', label: 'Kinyarwanda', apiLocale: 'RW' }
];

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: {
      en: { translation: en },
      fr: { translation: fr },
      rw: { translation: rw }
    },
    fallbackLng: 'en',
    supportedLngs: SUPPORTED_LANGUAGES.map((language) => language.code),
    interpolation: { escapeValue: false },
    detection: {
      order: ['localStorage', 'navigator'],
      lookupLocalStorage: 'bfh.lang',
      caches: ['localStorage']
    }
  });

export default i18n;
