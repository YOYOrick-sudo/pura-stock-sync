import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { TALEN, VOERTAAL } from '@/lib/taalTerugval';
import nl from './nl.json';
import en from './en.json';
import es from './es.json';
import midslandNl from './midsland-nl.json';
import midslandEn from './midsland-en.json';
import midslandEs from './midsland-es.json';

export const TAAL_SLEUTEL = 'app-taal';

function opgeslagenTaal() {
  try {
    const t = localStorage.getItem(TAAL_SLEUTEL);
    return t && (TALEN as readonly string[]).includes(t) ? t : VOERTAAL;
  } catch {
    return VOERTAAL;
  }
}

void i18n.use(initReactI18next).init({
  resources: {
    nl: { translation: nl, midsland: midslandNl },
    en: { translation: en, midsland: midslandEn },
    es: { translation: es, midsland: midslandEs },
  },
  lng: typeof window === 'undefined' ? VOERTAAL : opgeslagenTaal(),
  fallbackLng: VOERTAAL,
  interpolation: { escapeValue: false },
});

function zetHtmlTaal(taal: string) {
  if (typeof document !== 'undefined') document.documentElement.lang = taal;
}
zetHtmlTaal(i18n.language);
i18n.on('languageChanged', zetHtmlTaal);

export default i18n;
