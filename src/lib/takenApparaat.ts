// Welke takenlijst een Foodbar (Midsland)-iPad toont. West houdt zijn eigen tabs. Per apparaat opgeslagen; het account blijft gedeeld.
export type TakenApparaat = 'bediening' | 'keuken';

const SLEUTEL = 'foh_device_mode_midsland';

export function leesTakenApparaat(opslag: Pick<Storage, 'getItem'> | undefined = typeof window !== 'undefined' ? window.localStorage : undefined): TakenApparaat {
  if (!opslag) return 'bediening';
  const waarde = opslag.getItem(SLEUTEL);
  return waarde === 'keuken' ? 'keuken' : 'bediening';
}

export function bewaarTakenApparaat(modus: TakenApparaat): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(SLEUTEL, modus);
}

/** Afdeling in foh_tasks die dit apparaat toont. Midsland-bediening blijft 'voorkant' (bestaande data). */
export function afdelingVoorApparaat(locatie: string | null | undefined, modus: TakenApparaat): 'bediening' | 'keuken' | 'voorkant' {
  if (modus === 'keuken') return 'keuken';
  return locatie === 'West' ? 'bediening' : 'voorkant';
}

/** Overdracht: alleen de Foodbar splitst keuken en bediening; West heeft één overdracht. */
export function overdrachtAfdeling(locatie: string | null | undefined, modus: TakenApparaat): 'bediening' | 'keuken' {
  return locatie === 'Midsland' && modus === 'keuken' ? 'keuken' : 'bediening';
}
