import { useEffect, useState } from 'react';
import { leesTakenApparaat, TAKEN_APPARAAT_EVENT, type TakenApparaat } from '@/lib/takenApparaat';

/** Huidige Foodbar-iPad-afdeling, live bijgewerkt na wisselen. */
export function useTakenApparaat(): TakenApparaat {
  const [modus, setModus] = useState<TakenApparaat>(() => leesTakenApparaat());
  useEffect(() => {
    const opnieuw = () => setModus(leesTakenApparaat());
    window.addEventListener(TAKEN_APPARAAT_EVENT, opnieuw);
    window.addEventListener('storage', opnieuw);
    return () => {
      window.removeEventListener(TAKEN_APPARAAT_EVENT, opnieuw);
      window.removeEventListener('storage', opnieuw);
    };
  }, []);
  return modus;
}
