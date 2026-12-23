import { tx } from '@/i18n/tx';

/** In Midsland bepaalt de app de lijsttaal. West houdt de eigen NL/EN-knop. */
export function takenlijstTaal(locatie: string, scherm: string, lijst: 'nl' | 'en'): 'nl' | 'en' | 'es' {
  if (locatie !== 'Midsland') return lijst;
  return scherm === 'en' || scherm === 'es' ? scherm : 'nl';
}

/** Alleen weergave: vaste vertaling uit de taak, dan het woordenboek en uiteindelijk de bron. */
export function keukenChecklistTekst(bron: string, taal: string, engels?: string | null, spaans?: string | null): string {
  if (taal === 'en') return engels?.trim() || tx(bron);
  if (taal === 'es') return spaans?.trim() || tx(bron);
  return bron;
}

type Bron = { title?: string; description?: string | null };

/** Nooit een oude Spaanse opdracht laten staan als de oorspronkelijke opdracht verandert. */
export function vervallenSpaanseVelden(locatie: string, afdeling: string | null | undefined, oud: Bron | undefined, patch: Bron) {
  if (locatie !== 'Midsland' || (afdeling ?? 'voorkant') !== 'voorkant' || !oud) return {};
  return {
    ...(patch.title !== undefined && patch.title !== oud.title ? { title_es: null } : {}),
    ...(patch.description !== undefined && patch.description !== oud.description ? { description_es: null } : {}),
  };
}
