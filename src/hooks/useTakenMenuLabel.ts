import { useUserLocation } from '@/contexts/UserLocationContext';
import { useFoodbarTekst } from '@/hooks/useFoodbarTekst';
import { useTakenApparaat } from '@/hooks/useTakenApparaat';
import { mobielNavLabel } from '@/lib/mobieleNavigatie';

/** Mobiel menulabel: op de Foodbar volgt het takenitem iPad-afdeling en taal; West en andere items ongewijzigd. */
export function useMobielNavLabel() {
  const { userLocation } = useUserLocation();
  const { tf } = useFoodbarTekst(userLocation);
  const modus = useTakenApparaat();
  return (item: { url: string; title: string }) =>
    item.url === '/taken-bediening' && userLocation === 'Midsland'
      ? tf(modus === 'keuken' ? 'Taken keuken' : 'Taken bediening')
      : mobielNavLabel(item);
}
