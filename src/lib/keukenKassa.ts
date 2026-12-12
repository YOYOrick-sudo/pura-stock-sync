import { isMidslandKeuken } from './keukenFases';
/** Device presentation boundary, in addition to (not instead of) existing auth/RLS. */
export function kasGeblokkeerd(locatie: string | null | undefined, modus: string) {
  return isMidslandKeuken(locatie, modus);
}
export function kasMenuZichtbaar(url: string, locatie: string | null | undefined, modus: string) {
  return !kasGeblokkeerd(locatie, modus) || !['/kassatelling', '/kas-controle'].includes(url);
}
