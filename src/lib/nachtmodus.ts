/** Nachtmodus: 21:00 t/m 06:59 Amsterdamse tijd. */
export function isNachtUur(datum: Date = new Date()): boolean {
  const uur = Number(
    new Intl.DateTimeFormat('en-GB', { hour: '2-digit', hour12: false, timeZone: 'Europe/Amsterdam' })
      .format(datum),
  ) % 24;
  return uur >= 21 || uur < 7;
}
