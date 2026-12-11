import { enGB, es, nl } from 'date-fns/locale';
import i18n from './index';

/** Datum-locale voor schermtekst; stickers/ZPL gebruiken deze nooit. */
export function datumLocale() {
  const taal = i18n.language;
  return taal === 'en' ? enGB : taal === 'es' ? es : nl;
}
