import i18n from './index';

/** Presentation-only: never pass stored names, status codes or printer output here. */
export function vertaalMidsland(tekst: string, locatie: string | null | undefined, taal: string): string {
  if (locatie !== 'Midsland' || !['en', 'es'].includes(taal)) return tekst;
  const sleutel = tekst.replace(/\s+/g, ' ').trim();
  if (!sleutel) return tekst;
  const vertaald = i18n.t(sleutel, { ns: 'midsland', lng: taal, keySeparator: false, nsSeparator: false, defaultValue: sleutel });
  if (vertaald === sleutel) return tekst;
  return `${/^\s/.test(tekst) ? ' ' : ''}${vertaald}${/\s$/.test(tekst) ? ' ' : ''}`;
}