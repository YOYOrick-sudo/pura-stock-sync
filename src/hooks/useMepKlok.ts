import { useEffect, useState } from 'react';

/** Werk de dag en avondgrens ook bij als het scherm open blijft of de iPad ontwaakt. */
export function useMepKlok(actief: boolean): Date {
  const [nu, setNu] = useState(() => new Date());
  useEffect(() => {
    if (!actief) return;
    let timer: number;
    const ververs = () => {
      window.clearTimeout(timer);
      const tijd = new Date();
      setNu(tijd);
      // Zowel 17.00 als middernacht valt in Amsterdam op een heel UTC-uur.
      const uur = 3_600_000;
      timer = window.setTimeout(ververs, uur - (tijd.getTime() % uur));
    };
    ververs();
    window.addEventListener('focus', ververs);
    window.addEventListener('pageshow', ververs);
    document.addEventListener('visibilitychange', ververs);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('focus', ververs);
      window.removeEventListener('pageshow', ververs);
      document.removeEventListener('visibilitychange', ververs);
    };
  }, [actief]);
  return actief ? nu : new Date();
}
