// Pure planning van afvaltaken: geen database, geen netwerk. Getest in planning.test.ts.

export const LOCATIONS = ['Midsland', 'West'] as const;
export type Loc = typeof LOCATIONS[number];

export const SOURCE_LABEL = { tst: 'TST (grote)', gemeente: 'Gemeente' } as const;
export const FRACTION_LABEL = {
  restafval: 'Restafval',
  gft: 'GFT',
  papier: 'Papier',
  glas: 'Glas',
  klein_tuinafval: 'Klein tuinafval',
} as const;

// Vaste gesloten weekdagen (0=zon ... 6=zat)
const CLOSED_DOW: Record<Loc, Set<number>> = {
  Midsland: new Set([1, 2]), // ma + di
  West: new Set([3]),         // wo
};
// Losse dagen die tóch open zijn
const OPEN_EXCEPTIONS: Record<Loc, Set<string>> = {
  Midsland: new Set(['2026-06-15', '2026-06-16', '2026-12-29']),
  West: new Set(),
};
// Losse dagen die tóch dicht zijn
const CLOSED_EXCEPTIONS: Record<Loc, Set<string>> = {
  Midsland: new Set(['2026-12-26']),
  West: new Set(),
};
// Sluitingsperiodes (van t/m)
const CLOSED_RANGES: Record<Loc, [string, string][]> = {
  Midsland: [['2027-01-11', '2027-02-11']], // winterstop
  West: [],
};

// Midsland: een container gaat hooguit zoveel dagen vóór de ophaaldag aan de weg
// (zondag voor woensdag). Verder terug = sluitingsperiode: dan geen taak.
const MIDSLAND_MAX_DAGEN_VOORAF = 3;

export function plusDagen(dateStr: string, n: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}

export function isClosed(loc: Loc, dateStr: string): boolean {
  if (OPEN_EXCEPTIONS[loc].has(dateStr)) return false;
  if (CLOSED_EXCEPTIONS[loc].has(dateStr)) return true;
  if (CLOSED_RANGES[loc].some(([van, tot]) => dateStr >= van && dateStr <= tot)) return true;
  const [y, m, d] = dateStr.split('-').map(Number);
  return CLOSED_DOW[loc].has(new Date(Date.UTC(y, m - 1, d)).getUTCDay());
}

/** Dag waarop de container aan de weg moet; null = geen taak plannen. */
export function sluitDatum(loc: Loc, pickupDate: string): string | null {
  if (loc === 'West') {
    // Ongewijzigd: laatste open dag binnen 7 dagen, anders de dag ervoor.
    for (let i = 1; i <= 7; i++) {
      const s = plusDagen(pickupDate, -i);
      if (!isClosed(loc, s)) return s;
    }
    return plusDagen(pickupDate, -1);
  }
  for (let i = 1; i <= MIDSLAND_MAX_DAGEN_VOORAF; i++) {
    const s = plusDagen(pickupDate, -i);
    if (!isClosed(loc, s)) return s;
  }
  return null;
}

/** Mag de sluit-taak in deze run worden aangemaakt? */
export function sluitNuAanmaken(loc: Loc, dueDate: string, today: string): boolean {
  // West ongewijzigd (vandaag of eerder); Midsland alleen op de dag zelf: geen inhaalacties.
  return loc === 'West' ? dueDate <= today : dueDate === today;
}

export interface Pickup { id: string; pickup_date: string; source: string; fraction: string }
export interface TaakPayload {
  location: Loc; title: string; due_date: string; phase: 'sluit' | 'tussen';
  category: string; department: string; priority: number; estimated_minutes: number; description: string;
}

function label(p: Pickup): string {
  const bron = SOURCE_LABEL[p.source as keyof typeof SOURCE_LABEL];
  const fractie = FRACTION_LABEL[p.fraction as keyof typeof FRACTION_LABEL];
  if (!bron || !fractie) throw new Error(`onbekende bron of fractie: ${p.source}/${p.fraction}`);
  return `${bron} ${fractie}`;
}

export function sluitTaak(loc: Loc, p: Pickup, dueDate: string): TaakPayload {
  return {
    location: loc,
    title: `🗑️ ${label(p)}-container aan de weg zetten`,
    due_date: dueDate,
    phase: 'sluit',
    // West: bundel in dezelfde "Extra Maandag"-categorie als de andere wekelijkse extras.
    category: loc === 'West' ? 'Extra Maandag' : 'Afval',
    department: loc === 'West' ? 'samen' : 'voorkant',
    priority: 1,
    estimated_minutes: 5,
    description: `Container wordt opgehaald op ${p.pickup_date}`,
  };
}

export function tussenTaak(p: Pickup, today: string): TaakPayload {
  return {
    location: 'Midsland',
    title: `♻️ Lege ${label(p)}-container ophalen`,
    due_date: today,
    phase: 'tussen',
    category: 'Afval',
    department: 'voorkant',
    priority: 2,
    estimated_minutes: 5,
    description: 'Container terug van straat halen',
  };
}
