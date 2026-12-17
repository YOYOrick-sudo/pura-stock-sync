import type { KeukenVertaalVeld } from '@/lib/keukenVertaalWeergave';

export type KeukenVertaalAntwoord = { fields: KeukenVertaalVeld[]; pending: boolean; overgeslagen?: boolean };

/**
 * Antwoord voor een aanvraag die in de wachtrij verouderd raakte (taal of bron al gewisseld):
 * er gaat niets naar de server. Voor de overdracht is dit géén geslaagde lege vertaling.
 */
export function overgeslagenAntwoord(kind: string): KeukenVertaalAntwoord {
  return kind === 'overdracht' ? { fields: [], pending: false, overgeslagen: true } : { fields: [], pending: false };
}

/** Een overgeslagen aanvraag is direct verouderd, zodat terugschakelen opnieuw vraagt. */
export function vertaalStaleTime(data: KeukenVertaalAntwoord | undefined): number {
  return data?.overgeslagen ? 0 : 30 * 60 * 1000;
}

/** Telt als "nog geen antwoord" voor de status. */
export function zonderAntwoord(data: KeukenVertaalAntwoord | undefined): boolean {
  return !data || !!data.overgeslagen;
}
