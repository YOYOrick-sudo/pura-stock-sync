/** Moet het aanvragenblok vanzelf openklappen? Alleen als er méér open aanvragen zijn dan bij de laatste keer zien. */
export function moetOpenklappen(gezien: number | null, huidig: number): boolean {
  if (huidig <= 0) return false;
  if (gezien == null) return true;
  return huidig > gezien;
}
