import { isMidslandScherm } from '@/i18n/schermVestiging';
import { tx, useTaalVersie } from '@/i18n/tx';

export function DialogCloseLabel() {
  useTaalVersie();
  return isMidslandScherm() ? tx('Sluiten') : 'Close';
}
