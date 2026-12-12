import { useTranslation } from 'react-i18next';
import { useUserLocation } from '@/contexts/UserLocationContext';
import { isMidslandKeuken } from '@/lib/keukenFases';
import { vasteHandelingLabel } from '@/lib/mepHandelingLabel';
import { useTakenApparaat } from '@/hooks/useTakenApparaat';
import { useKeukenVertaling } from '@/hooks/useKeukenVertaling';
import type { KeukenBronSoort } from '@/lib/keukenVertaalWeergave';
import { KeukenVertalingInfo } from './KeukenVertalingInfo';

interface Props {
  kind: KeukenBronSoort;
  id: string;
  versie: string;
  veld: string;
  bron: string;
  info?: boolean;
}

/** Only translate presentation text; callers use the original records for edits and labels. */
export function KeukenBronTekst(props: Props) {
  const modus = useTakenApparaat();
  return modus === 'keuken' ? <VertaaldVeld {...props} /> : <>{props.bron}</>;
}

function VertaaldVeld({kind, id, versie, veld, bron, info}: Props) {
  const vertaling = useKeukenVertaling(kind, id, versie);
  return <>{vertaling.tekst(veld, bron)}{info && vertaling.actief && (
    <KeukenVertalingInfo bron={bron} fields={vertaling.fields} fout={vertaling.fout} />
  )}</>;
}

/** Select option with translated label (a native option only accepts plain text); value stays the source ID. */
export function KeukenBronOptie(props: Props & { value: string }) {
  const modus = useTakenApparaat();
  return modus === 'keuken' ? <VertaaldeOptie {...props} /> : <option value={props.value}>{props.bron}</option>;
}
function VertaaldeOptie({kind, id, versie, veld, bron, value}: Props & { value: string }) {
  const vertaling = useKeukenVertaling(kind, id, versie);
  return <option value={value}>{vertaling.tekst(veld, bron)}</option>;
}

/** Vast label voor een MEP-handeling in de Midsland-keuken (bv. Rijgen); null = bestaande weergave gebruiken. Bronwaarde blijft ongewijzigd. */
export function useVasteHandeling() {
  const modus = useTakenApparaat();
  const { userLocation } = useUserLocation();
  const { i18n } = useTranslation();
  return (naam: string | null | undefined) => (isMidslandKeuken(userLocation, modus) ? vasteHandelingLabel(naam, i18n.language) : null);
}
