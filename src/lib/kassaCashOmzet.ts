/** West mag €0 cash-omzet invullen. Midsland blijft een bedrag groter dan 0 eisen. Leeg blijft ongeldig. */
export function isCashOmzetGeldig(cashOmzet: number | '', locatie: string | null | undefined): boolean {
  if (cashOmzet === '') return false;
  if (locatie === 'West') return !(cashOmzet < 0);
  return !(cashOmzet <= 0);
}
