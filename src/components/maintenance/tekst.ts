import { tx } from '@/i18n/tx';
import { PLEK_OPTIONS } from '@/types/maintenance';

export function onderhoudTekst(tekst: string) {
  return tx(tekst, { context: 'onderhoud' });
}

// Only translate the app's fixed choices. Historical free-text areas keep their original names.
export function onderhoudPlek(plek: string) {
  return PLEK_OPTIONS.some((optie) => optie === plek) ? onderhoudTekst(plek) : plek;
}
