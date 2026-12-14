import { AlertTriangle, Languages } from 'lucide-react';

const TEKST = {
  bezig: { nl: 'Vertalen… je ziet nu het Nederlandse origineel.', en: 'Translating… you are seeing the Dutch original for now.', es: 'Traduciendo… por ahora ves el original en neerlandés.' },
  fout: { nl: 'Vertalen is niet gelukt. Je ziet het Nederlandse origineel.', en: 'Translation failed. You are seeing the Dutch original.', es: 'La traducción ha fallado. Ves el original en neerlandés.' },
  deels: { nl: '{{n}} onderdeel/onderdelen niet zeker vertaald: daar staat het Nederlandse origineel.', en: '{{n}} part(s) could not be translated with certainty: the Dutch original is shown there.', es: '{{n}} parte(s) sin traducción segura: ahí se muestra el original en neerlandés.' },
} as const;

/** Lokale melding bij vertaalde keukentekst: laden, mislukt of deels op de veilige bron gebleven. */
export function KeukenVertaalStatus({ taal, bezig, fout, onvertaald = 0 }: { taal: string; bezig: boolean; fout: boolean; onvertaald?: number }) {
  if (taal !== 'en' && taal !== 'es') return null;
  const soort = fout ? 'fout' : bezig ? 'bezig' : onvertaald > 0 ? 'deels' : null;
  if (!soort) return null;
  const Icoon = soort === 'bezig' ? Languages : AlertTriangle;
  return (
    <p role="status" className={`flex items-start gap-2 text-sm ${soort === 'bezig' ? 'text-muted-foreground' : 'text-warning'}`}>
      <Icoon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
      <span>{TEKST[soort][taal].replace('{{n}}', String(onvertaald))}</span>
    </p>
  );
}
