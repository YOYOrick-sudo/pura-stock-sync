import { useCallback, useMemo, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { supabase } from '@/integrations/supabase/client';
import { useTakenApparaat } from '@/hooks/useTakenApparaat';
import { useUserLocation } from '@/contexts/UserLocationContext';
import { isMidslandKeuken } from '@/lib/keukenFases';

type Titel = { id: string; bron: string; text: string };

/**
 * Vertaalde recepttitels voor de Midsland keuken-iPad in één verzoek (geen aanvraag per rij).
 * versie: wijzigt wanneer de receptenlijst wijzigt, zodat nieuwe namen worden meegenomen.
 */
export function useKeukenReceptTitels(versie: string) {
  const { userLocation } = useUserLocation();
  const modus = useTakenApparaat();
  const { i18n } = useTranslation();
  const taal = i18n.language === 'en' ? 'en' : i18n.language === 'es' ? 'es' : 'nl';
  const actief = isMidslandKeuken(userLocation, modus) && taal !== 'nl';
  const begonnen = useRef({ sleutel: '', tijd: Date.now() });
  const sleutel = `${taal}|${versie}`;
  if (begonnen.current.sleutel !== sleutel) begonnen.current = { sleutel, tijd: Date.now() };

  const query = useQuery({
    queryKey: ['keuken-recept-titels', userLocation, modus, taal, versie],
    enabled: actief && !!versie,
    staleTime: 30 * 60 * 1000,
    gcTime: 60 * 60 * 1000,
    retry: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    queryFn: async () => {
      const { data, error } = await supabase.functions.invoke('foodbar-keuken-vertalen', {
        body: { kind: 'receptlijst', taal, locatie: 'Midsland', afdeling: 'keuken' },
      });
      if (error) throw error;
      if (!Array.isArray(data?.titels)) throw new Error('translation_contract');
      return { titels: data.titels as Titel[], pending: !!data.pending };
    },
    // Nieuwe titels worden op de server gebundeld vertaald; hier alleen opnieuw lezen, begrensd in tijd.
    refetchInterval: (q) => (q.state.data?.pending && Date.now() - begonnen.current.tijd < 15 * 60_000 ? 15000 : false),
  });

  const opId = useMemo(() => new Map((actief ? query.data?.titels ?? [] : []).map((t) => [t.id, t])), [actief, query.data]);
  /** Getoonde titel; alleen als de vertaling bij exact deze bronnaam hoort, anders het origineel. */
  const titel = useCallback(
    (recept: { id: string; name: string }) => {
      const t = opId.get(recept.id);
      return t && t.bron === recept.name ? t.text : recept.name;
    },
    [opId],
  );
  return {
    actief,
    taal,
    titel,
    bezig: actief && ((query.isFetching && !query.data) || !!query.data?.pending),
    fout: actief && query.isError,
  };
}
