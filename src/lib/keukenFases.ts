/** Presentation scope only: never changes persisted phases or other locations. */
export type TakenFase = 'open' | 'tussen' | 'borrel' | 'sluit';
export function isMidslandKeuken(locatie: string | null | undefined, modus: string) {
  return locatie === 'Midsland' && modus === 'keuken';
}
export function toegestaneTakenFases(locatie: string | null | undefined, modus: string): TakenFase[] {
  if (locatie === 'West') return ['open', 'sluit'];
  return isMidslandKeuken(locatie, modus) ? ['open', 'tussen', 'sluit'] : ['open', 'tussen', 'borrel', 'sluit'];
}
export function veiligeKeukenFase(fase: string, locatie: string | null | undefined, modus: string): TakenFase {
  if (!isMidslandKeuken(locatie, modus)) return fase as TakenFase;
  return fase === 'tussen' || fase === 'sluit' ? fase : 'open';
}
export function automatischeKeukenFase(taken: {phase?: string | null; completed: boolean}[], tijdFase: TakenFase): TakenFase {
  return (['open', 'tussen', 'sluit'] as const).find(f => taken.some(t => t.phase === f && !t.completed))
    ?? veiligeKeukenFase(tijdFase, 'Midsland', 'keuken');
}
