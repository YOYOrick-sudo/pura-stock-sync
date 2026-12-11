import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { TALEN, VOERTAAL } from '@/lib/taalTerugval';
import nl from './nl.json';
import en from './en.json';
import es from './es.json';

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
  resources: { nl: { translation: nl }, en: { translation: en }, es: { translation: es } },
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
