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
  window.dispatchEvent(new Event(TAKEN_APPARAAT_EVENT));
}

/** Event zodat menu, kop en overdracht direct de nieuwe iPad-afdeling tonen. */
export const TAKEN_APPARAAT_EVENT = 'taken-apparaat-gewijzigd';

/** Afdeling in foh_tasks die dit apparaat toont. Midsland-bediening blijft 'voorkant' (bestaande data). */
export function afdelingVoorApparaat(locatie: string | null | undefined, modus: TakenApparaat): 'bediening' | 'keuken' | 'voorkant' {
  if (modus === 'keuken') return 'keuken';
  return locatie === 'West' ? 'bediening' : 'voorkant';
}

/** Overdracht: alleen de Foodbar splitst keuken en bediening; West heeft één overdracht. */
export function overdrachtAfdeling(locatie: string | null | undefined, modus: TakenApparaat): 'bediening' | 'keuken' {
  return locatie === 'Midsland' && modus === 'keuken' ? 'keuken' : 'bediening';
}

/** Hoort een foh-taak/template (Foodbar) bij deze iPad? Keuken = alleen 'keuken'; bediening = alleen 'voorkant' en historisch NULL. 'achterkant' en onbekende waarden horen bij geen van beide. */
export function hoortBijMidslandApparaat(department: string | null | undefined, modus: TakenApparaat): boolean {
  if (modus === 'keuken') return department === 'keuken';
  return department === 'voorkant' || department === null || department === undefined;
}

/** PostgREST-filter (voor .or) dat dezelfde regel toepast als hoortBijMidslandApparaat. */
export function midslandAfdelingFilter(modus: TakenApparaat): string {
  return modus === 'keuken' ? 'department.eq.keuken' : 'department.is.null,department.eq.voorkant';
}

/** Afdeling voor /taken/beheer op de Foodbar: 'keuken' en 'achterkant' blijven zo; zonder parameter volgt de iPad-afdeling, anders voorkant. */
export function midslandBeheerAfdeling(param: string | null | undefined, modus: TakenApparaat = 'bediening'): 'keuken' | 'achterkant' | 'voorkant' {
  if (param === 'keuken' || param === 'achterkant' || param === 'voorkant') return param;
  if (!param) return modus === 'keuken' ? 'keuken' : 'voorkant';
  return 'voorkant';
}
