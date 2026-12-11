import { enGB, es, nl } from 'date-fns/locale';
import i18n from './index';
import { isMidslandScherm } from './schermVestiging';

const schermTaal = () => isMidslandScherm() ? i18n.language : 'nl';

/** Datum-locale voor schermtekst; stickers/ZPL gebruiken deze nooit. */
export function datumLocale() {
  const taal = schermTaal();
  return taal === 'en' ? enGB : taal === 'es' ? es : nl;
}

/** BCP-47-taalcode voor Intl/toLocale*-opmaak van schermtekst (nooit voor stickers). */
export function taalTag(): string {
  const taal = schermTaal();
  return taal === 'en' ? 'en-GB' : taal === 'es' ? 'es-ES' : 'nl-NL';
}

/** Intl.NumberFormat dat bij elke aanroep de huidige taal volgt. */
export function getalOpmaak(opties?: Intl.NumberFormatOptions) {
  const cache = new Map<string, Intl.NumberFormat>();
  const fmt = () => {
    const tag = taalTag();
    if (!cache.has(tag)) cache.set(tag, new Intl.NumberFormat(tag, opties));
    return cache.get(tag)!;
  };
  return { format: (n: number | bigint) => fmt().format(n), formatToParts: (n: number | bigint) => fmt().formatToParts(n), resolvedOptions: () => fmt().resolvedOptions() };
}

/** Intl.DateTimeFormat dat bij elke aanroep de huidige taal volgt. */
export function datumOpmaak(opties?: Intl.DateTimeFormatOptions) {
  const cache = new Map<string, Intl.DateTimeFormat>();
  const fmt = () => {
    const tag = taalTag();
    if (!cache.has(tag)) cache.set(tag, new Intl.DateTimeFormat(tag, opties));
    return cache.get(tag)!;
  };
  return { format: (d?: Date | number) => fmt().format(d), formatToParts: (d?: Date | number) => fmt().formatToParts(d) };
}

const NL_DAG = ['zo', 'ma', 'di', 'wo', 'do', 'vr', 'za'];

/** Vertaal een Nederlandse korte dagnaam ('ma', 'Din', …) naar de schermtaal; Nederlands blijft ongewijzigd. */
export function dagKort(nl: string): string {
  if (schermTaal() === 'nl') return nl;
  const i = NL_DAG.indexOf(nl.toLowerCase().slice(0, 2));
  if (i < 0) return nl;
  const s = new Intl.DateTimeFormat(taalTag(), { weekday: 'short', timeZone: 'UTC' }).format(new Date(Date.UTC(2026, 0, 4 + i, 12))).replace('.', '');
  return /^[A-ZÀ-Ý]/.test(nl) ? s.charAt(0).toUpperCase() + s.slice(1) : s.toLowerCase();
}

/** Maandnaam (0–11) in de schermtaal; Nederlands gebruikt de meegegeven lijst. */
export function maandNaam(index: number, nlLijst: readonly string[]): string {
  if (schermTaal() === 'nl') return nlLijst[index];
  const lang = (nlLijst[index] ?? '').length > 4;
  return new Intl.DateTimeFormat(taalTag(), { month: lang ? 'long' : 'short', timeZone: 'UTC' }).format(new Date(Date.UTC(2026, index, 15))).replace('.', '');
}
