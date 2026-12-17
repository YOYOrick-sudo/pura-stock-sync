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
// Midsland: de lege container komt terug op de eerste open dag vanaf de ophaaldag,
// hooguit zoveel dagen later. Verder weg = sluitingsperiode: dan geen taak.
const MIDSLAND_MAX_DAGEN_ACHTERAF = 3;
// Afvaltaken staan onderaan hun lijst (na elke gewone taak).
export const AFVAL_SORT_ORDER = 9990;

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

/**
 * Midsland: dag waarop de lege container terug mag (openlijst). Nooit vóór de ophaaldag;
 * null = geen taak (niet buiten gezet, of geen open dag binnen de grens).
 */
export function terugDatum(pickupDate: string): string | null {
  if (!sluitDatum('Midsland', pickupDate)) return null;
  for (let i = 0; i <= MIDSLAND_MAX_DAGEN_ACHTERAF; i++) {
    const d = plusDagen(pickupDate, i);
    if (!isClosed('Midsland', d)) return d;
  }
  return null;
}

/** Zelfde fysieke container (bron + afvalsoort). */
export const containerSleutel = (p: Pick<Pickup, 'source' | 'fraction'>) => `${p.source}|${p.fraction}`;

/** Mag de sluit-taak in deze run worden aangemaakt? */
export function sluitNuAanmaken(loc: Loc, dueDate: string, today: string): boolean {
  // West ongewijzigd (vandaag of eerder); Midsland alleen op de dag zelf: geen inhaalacties.
  return loc === 'West' ? dueDate <= today : dueDate === today;
}

export interface Pickup { id: string; pickup_date: string; source: string; fraction: string }
export interface TaakPayload {
  location: Loc; title: string; due_date: string; phase: 'sluit' | 'tussen' | 'open';
  category: string; department: string; priority: number; estimated_minutes: number; description: string;
  sort_order?: number;
}

function label(p: Pickup): string {
  const bron = SOURCE_LABEL[p.source as keyof typeof SOURCE_LABEL];
  const fractie = FRACTION_LABEL[p.fraction as keyof typeof FRACTION_LABEL];
  if (!bron || !fractie) throw new Error(`onbekende bron of fractie: ${p.source}/${p.fraction}`);
  return `${bron} ${fractie}`;
}

/** Container aan de weg (gekoppeld via sluit_task_id). West: sluitlijst; Midsland: onderaan de tussenlijst. */
export function sluitTaak(loc: Loc, p: Pickup, dueDate: string): TaakPayload {
  const basis = {
    location: loc,
    title: `🗑️ ${label(p)}-container aan de weg zetten`,
    due_date: dueDate,
    priority: 1,
    estimated_minutes: 5,
    description: `Container wordt opgehaald op ${p.pickup_date}`,
  };
  // West ongewijzigd: bundel in dezelfde "Extra Maandag"-categorie als de andere wekelijkse extras.
  if (loc === 'West') return { ...basis, phase: 'sluit', category: 'Extra Maandag', department: 'samen' };
  return { ...basis, phase: 'tussen', category: 'Afval', department: 'voorkant', sort_order: AFVAL_SORT_ORDER };
}

/** Midsland: lege container terughalen (gekoppeld via tussen_task_id), op de openlijst. */
export function terugTaak(p: Pickup, dueDate: string): TaakPayload {
  return {
    location: 'Midsland',
    title: `♻️ ${label(p)}-container terughalen – pas als hij leeg is`,
    due_date: dueDate,
    phase: 'open',
    category: 'Afval',
    department: 'voorkant',
    priority: 2,
    estimated_minutes: 5,
    description: `Lediging gepland op ${p.pickup_date}. Nog vol? Laat hem staan en haal hem later vandaag terug.`,
    sort_order: AFVAL_SORT_ORDER,
  };
}
