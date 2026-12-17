import { AlertTriangle, Languages } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { OverdrachtStatus } from '@/lib/overdrachtVertaling';

type Taal = 'nl' | 'en' | 'es';
const TEKST: Record<NonNullable<OverdrachtStatus>['soort'] | 'opnieuw', Record<Taal, string>> = {
  bezig: { nl: 'Vertalen… je ziet nu de oorspronkelijke tekst.', en: 'Translating… you are seeing the original text for now.', es: 'Traduciendo… por ahora ves el texto original.' },
  fout: { nl: 'Vertalen is niet gelukt. Je ziet de oorspronkelijke tekst.', en: 'Translation failed. You are seeing the original text.', es: 'La traducción ha fallado. Ves el texto original.' },
  deels: { nl: '{{n}} regel(s) niet zeker vertaald: daar staat de oorspronkelijke tekst.', en: '{{n}} line(s) could not be translated with certainty: the original text is shown there.', es: '{{n}} línea(s) sin traducción segura: ahí se muestra el texto original.' },
  bron: { nl: 'Geen zekere vertaling: je ziet de oorspronkelijke tekst.', en: 'No certain translation: you are seeing the original text.', es: 'Sin traducción segura: ves el texto original.' },
  opnieuw: { nl: 'Opnieuw', en: 'Try again', es: 'Reintentar' },
};

/** Lokale melding onder de vertaalde keukenoverdracht; de overdracht zelf blijft altijd leesbaar. */
export function OverdrachtVertaalStatus({ taal, status, onOpnieuw }: { taal: string; status: OverdrachtStatus; onOpnieuw: () => void }) {
  if (!status) return null;
  const t: Taal = taal === 'en' || taal === 'es' ? taal : 'nl';
  const Icoon = status.soort === 'bezig' ? Languages : AlertTriangle;
  return (
    <div role="status" className={`flex items-center gap-2 text-sm ${status.soort === 'bezig' ? 'text-muted-foreground' : 'text-warning'}`}>
      <Icoon className="h-4 w-4 shrink-0" aria-hidden />
      <span className="flex-1">{TEKST[status.soort][t].replace('{{n}}', String(status.aantal))}</span>
      {status.soort === 'fout' && <Button variant="outline" size="touch" onClick={onOpnieuw}>{TEKST.opnieuw[t]}</Button>}
    </div>
  );
}
