import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { useTakenApparaat } from '@/hooks/useTakenApparaat';
import { useUserLocation } from '@/contexts/UserLocationContext';
import { isMidslandKeuken } from '@/lib/keukenFases';
import { keukenEenheidLabel } from '@/lib/keukenEenheid';

/** Eenheid in de schermtaal, alleen op de Midsland keuken-iPad en alleen voor weergave; elders en bij opslaan de bronwaarde. */
export function useKeukenEenheid() {
  const { userLocation } = useUserLocation();
  const modus = useTakenApparaat();
  const { i18n } = useTranslation();
  const actief = isMidslandKeuken(userLocation, modus);
  const taal = i18n.language;
  return useCallback((eenheid: string | null | undefined) => (actief ? keukenEenheidLabel(eenheid, taal) : eenheid ?? ''), [actief, taal]);
}
