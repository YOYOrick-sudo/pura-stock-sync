import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useKeukenEenheid } from '@/hooks/useKeukenEenheid';
import { useTakenApparaat } from '@/hooks/useTakenApparaat';
import { isMidslandKeuken } from '@/lib/keukenFases';
import { formatMepHoeveelheidMidsland, mepEenheidNaam, type MepTaal } from '@/lib/mep-hoeveelheid';

/**
 * Hoeveelheden op de Midsland-MEP: "2 zwarte bakken", "2× het recept", nooit "batch".
 * Vertaald op de keuken-iPad, anders Nederlands. Alleen weergave; West gebruikt dit niet.
 */
export function useMepHoeveelheid(vestiging: string | null | undefined) {
  const vertaal = useKeukenEenheid();
  const modus = useTakenApparaat();
  const { i18n } = useTranslation();
  const midsland = vestiging === 'Midsland';
  const lang = i18n.language;
  const taal: MepTaal = isMidslandKeuken(vestiging, modus) && (lang === 'en' || lang === 'es') ? lang : 'nl';
  return useMemo(
    () => ({
      midsland,
      naam: (eenheid: string | null | undefined) => mepEenheidNaam(eenheid, taal, vertaal),
      formatteer: (aantal: number | null | undefined, eenheid: string | null | undefined) =>
        formatMepHoeveelheidMidsland(aantal, eenheid, taal, vertaal),
    }),
    [midsland, taal, vertaal],
  );
}
