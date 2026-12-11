const VRAAG = '(prefers-color-scheme: dark)';

/** True als het apparaat (iPad/telefoon/laptop) zelf op donker staat. */
export function apparaatIsDonker(): boolean {
  return typeof window !== 'undefined' && !!window.matchMedia?.(VRAAG).matches;
}

/** Roept terug bij elke wisseling van het apparaat; geeft een opruimfunctie terug. */
export function volgApparaatThema(terug: (donker: boolean) => void): () => void {
  if (typeof window === 'undefined' || !window.matchMedia) return () => {};
  const mq = window.matchMedia(VRAAG);
  const opWissel = () => terug(mq.matches);
  opWissel();
  mq.addEventListener('change', opWissel);
  return () => mq.removeEventListener('change', opWissel);
}
