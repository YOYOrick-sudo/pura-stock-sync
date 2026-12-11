import { useTranslation } from 'react-i18next';
import { vertaalFoodbar } from '@/i18n/takenFoodbar';

/** Vertaalt alleen op de Foodbar (Midsland); West blijft altijd de Nederlandse tekst tonen. */
export function useFoodbarTekst(locatie: string | null | undefined) {
  const { i18n } = useTranslation();
  const taal = locatie === 'Midsland' ? i18n.language : 'nl';
  const tf = (nl: string, vars?: Record<string, string | number>) => vertaalFoodbar(nl, taal, vars);
  return { tf, taal };
}
