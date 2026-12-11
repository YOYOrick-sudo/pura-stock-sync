import { useSyncExternalStore } from 'react';
import { isMidslandScherm, luisterNaarSchermVestiging } from './schermVestiging';
import { useTranslation } from 'react-i18next';
import i18n from './index';

/**
 * Vertaal een vaste schermtekst. De Nederlandse tekst is zelf de sleutel (namespace "ui"),
 * zodat Nederlands altijd de terugval is. Variabelen als {{naam}}.
 */
export function tx(tekst: string, vars?: Record<string, unknown>): string {
  return i18n.t(tekst, { lng: isMidslandScherm() ? i18n.language : 'nl', ns: 'ui', keySeparator: false, nsSeparator: false, defaultValue: tekst, ...(vars ?? {}) }) as string;
}

/** Laat een component opnieuw tekenen als de taal wisselt. */
export function useTaalVersie(): string {
  const { i18n: inst } = useTranslation();
  const midsland = useSyncExternalStore(luisterNaarSchermVestiging, isMidslandScherm, () => false);
  return midsland ? inst.language : 'nl';
}
