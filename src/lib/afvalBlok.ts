// Vast datumbereik per blok van 8 weken voor de afvalkalender. Elke week van het
// blok valt volledig binnen het bereik, zodat heen en terug bladeren dezelfde
// gegevens toont. Rekent op datumtekst (UTC), dus zonder tijdzone- of jaarwisselfouten.
export const AFVAL_BLOK_WEKEN = 8;
const MARGE_TERUG = 35; // de dashboardmelding kijkt, net als voorheen, minstens 30 dagen terug
const MARGE_VOORUIT = 7;

function plusDagen(datum: string, n: number): string {
  const [y, m, d] = datum.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}

export function maandagVan(datum: string): string {
  const [y, m, d] = datum.split('-').map(Number);
  const dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return plusDagen(datum, -((dow + 6) % 7));
}

export function vandaagAmsterdam(nu: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Amsterdam', year: 'numeric', month: '2-digit', day: '2-digit',
  }).format(nu);
}

export function afvalBlokBereik(vandaag: string, weekOffset: number): { blok: number; van: string; tot: string } {
  const blok = Math.floor(weekOffset / AFVAL_BLOK_WEKEN);
  const eersteMaandag = plusDagen(maandagVan(vandaag), blok * AFVAL_BLOK_WEKEN * 7);
  return {
    blok,
    van: plusDagen(eersteMaandag, -MARGE_TERUG),
    tot: plusDagen(eersteMaandag, AFVAL_BLOK_WEKEN * 7 - 1 + MARGE_VOORUIT),
  };
}
