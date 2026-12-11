import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { TALEN, VOERTAAL } from '@/lib/taalTerugval';
import nl from './nl.json';
import en from './en.json';
import es from './es.json';
import uiEn from './ui.en.json';
import uiEs from './ui.es.json';
import { onderhoudEn, onderhoudEs } from './onderhoud';

export const TAAL_SLEUTEL = 'app-taal';

export function opgeslagenTaal() {
  try {
    const t = localStorage.getItem(TAAL_SLEUTEL);
    return t && (TALEN as readonly string[]).includes(t) ? t : VOERTAAL;
  } catch {
    return VOERTAAL;
  }
}

void i18n.use(initReactI18next).init({
  resources: { nl: { translation: nl, ui: {} }, en: { translation: en, ui: { ...uiEn, ...onderhoudEn } }, es: { translation: es, ui: { ...uiEs, ...onderhoudEs } } },
  ns: ['translation', 'ui'],
  defaultNS: 'translation',
  lng: VOERTAAL,
  fallbackLng: VOERTAAL,
  interpolation: { escapeValue: false },
});

export default i18n;
