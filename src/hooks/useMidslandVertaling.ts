import { useTranslation } from 'react-i18next';
import { useUserLocation } from '@/contexts/UserLocationContext';
import { vertaalMidsland } from '@/i18n/midsland';
import { enGB, es, nl } from 'date-fns/locale';

/** New screen translations are opt-in for Midsland; existing West language behavior is untouched. */
export function useMidslandVertaling() {
  const { userLocation } = useUserLocation();
  const { i18n } = useTranslation();
  return (tekst: string) => vertaalMidsland(tekst, userLocation, i18n.language);
}

export function useMidslandDatumLocale() {
  const { userLocation } = useUserLocation();
  const { i18n } = useTranslation();
  return userLocation === 'Midsland' ? (i18n.language === 'en' ? enGB : i18n.language === 'es' ? es : nl) : nl;
}

export function useMidslandTaal() {
  const { userLocation } = useUserLocation();
  const { i18n } = useTranslation();
  return userLocation === 'Midsland' && ['en', 'es'].includes(i18n.language) ? i18n.language : 'nl';
}