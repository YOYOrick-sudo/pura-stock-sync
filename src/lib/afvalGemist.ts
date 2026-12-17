import type { WastePickup } from '@/hooks/useWastePickups';

type SluitStatus = Pick<WastePickup, 'pickup_date' | 'acknowledged_at' | 'sluit_completed'>;

/**
 * Eén eenduidige regel voor "gemist" in de afvalkalender, gebruikt op beide plekken
 * (de rode dagrand en het waarschuwingsteken bij een fractie).
 *
 * Alleen een bestaande gekoppelde sluittaak die aantoonbaar open is (sluit_completed === false),
 * niet is afgehandeld en waarvan de ophaaldatum verstreken is, mag als gemist worden getoond.
 * Geen taak of een onbekende status (undefined) levert nooit een gemist-claim op.
 */
export function isGemisteSluitTaak(pickup: SluitStatus, vandaag: string): boolean {
  return pickup.sluit_completed === false && !pickup.acknowledged_at && pickup.pickup_date < vandaag;
}
