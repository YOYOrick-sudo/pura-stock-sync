export const TALEN = ['nl', 'en', 'es'] as const;
export type Taal = (typeof TALEN)[number];
export const VOERTAAL: Taal = 'nl';
/** Na zoveel minuten zonder aanraken gaat het apparaat terug naar Nederlands. */
export const TERUGVAL_MS = 5 * 60_000;

export function moetTerugNaarNl(taal: string, laatsteActiviteit: number, nu: number): boolean {
  return taal !== VOERTAAL && nu - laatsteActiviteit >= TERUGVAL_MS;
}
