/**
 * Aantallen horen in het veld "Hoeveel", niet in de naam van een MEP-taak.
 * Anders krijg je lijsten met "Taco 4 a 5 stuks" en snelknoppen die per
 * hoeveelheid verdubbelen. Deze helper haalt een duidelijk herkenbaar aantal
 * uit de getypte tekst en laat de rest met rust.
 */

export const GN_EENHEDEN = ['GN 1/1', 'GN 1/2', 'GN 1/3', 'GN 1/4', 'GN 1/6', 'GN 1/9'] as const;

export const MEP_BASISEENHEDEN = ['stuks', 'gram', 'kg', 'liter', 'bak'] as const;
export const MEP_EENHEDEN = [...MEP_BASISEENHEDEN, ...GN_EENHEDEN] as const;

export const MEP_MIN_AANTAL = 0.5;

export function isGnEenheid(eenheid?: string | null): boolean {
  if (!eenheid) return false;
  return /^gn\s+1\/[123469]$/i.test(eenheid.trim());
}

export function mepAantalStap(eenheid?: string | null): number {
  return isGnEenheid(eenheid) ? 0.5 : 1;
}

export function rondMepAantal(waarde: number, min = MEP_MIN_AANTAL): number {
  return Math.round(Math.max(min, waarde) * 100) / 100;
}

export function formatMepAantal(aantal: number): string {
  if (Math.abs(aantal - 0.5) < 0.001) return '½';
  if (aantal > 1 && Math.abs((aantal % 1) - 0.5) < 0.001) return `${Math.floor(aantal)}½`;
  if (Number.isInteger(aantal)) return String(aantal);
  return String(aantal).replace('.', ',');
}

export function formatMepHoeveelheid(
  aantal: number | null | undefined,
  eenheid?: string | null,
): string | null {
  if (aantal == null) return null;
  const n = Number(aantal);
  if (!Number.isFinite(n)) return null;
  const getal = formatMepAantal(n);
  const schoon = eenheid?.trim() ?? '';
  if (!schoon) return getal;
  if (isGnEenheid(schoon)) {
    return Math.abs(n - 0.5) < 0.001 ? `${getal} ${schoon}` : `${getal} × ${schoon}`;
  }
  return `${getal} ${schoon}`;
}

// ===== Midsland: zwarte bak en "× het recept" =====
// Alleen weergave en keuze. De opgeslagen bronwaarde ('batch', 'Recept', 'zwarte bak') blijft staan;
// er is geen inhoud of omrekening voor een zwarte bak, en het recept zelf wijzigt niet.

export const MEP_ZWARTE_BAK = 'zwarte bak';
/** Bronwaarde voor "× het recept": dezelfde waarde die receptkoppelingen al gebruiken. */
export const MEP_RECEPT_BRON = 'batch';
export const MEP_EENHEDEN_MIDSLAND = [
  'stuks', 'gram', 'kg', 'liter', 'bak', MEP_ZWARTE_BAK, MEP_RECEPT_BRON, ...GN_EENHEDEN,
] as const;

export type MepTaal = 'nl' | 'en' | 'es';

const norm = (e?: string | null) => (e ?? '').trim().toLowerCase().replace(/\s+/g, ' ');
const RECEPT_VORMEN = new Set(['batch', 'recept', 'het recept', 'recepten', 'recipe', 'the recipe', 'receta', 'la receta']);
const ZWARTE_BAK_VORMEN = new Set([
  'zwarte bak', 'zwarte bakken', 'black container', 'black containers', 'recipiente negro', 'recipientes negros',
]);

export function isReceptEenheid(eenheid?: string | null): boolean {
  return RECEPT_VORMEN.has(norm(eenheid));
}
export function isZwarteBakEenheid(eenheid?: string | null): boolean {
  return ZWARTE_BAK_VORMEN.has(norm(eenheid));
}
/** Zelfde keuze, ook als de bronwaarde anders is geschreven ('batch' = 'Recept'). */
export function zelfdeMepEenheid(a?: string | null, b?: string | null): boolean {
  if (isReceptEenheid(a) || isReceptEenheid(b)) return isReceptEenheid(a) && isReceptEenheid(b);
  if (isZwarteBakEenheid(a) || isZwarteBakEenheid(b)) return isZwarteBakEenheid(a) && isZwarteBakEenheid(b);
  return (a ?? '').trim() === (b ?? '').trim();
}

const RECEPT_NAAM: Record<MepTaal, string> = { nl: 'recept', en: 'recipe', es: 'receta' };
const RECEPT_MAAL: Record<MepTaal, string> = { nl: 'het recept', en: 'the recipe', es: 'la receta' };
const ZWARTE_BAK_NAAM: Record<MepTaal, [enkel: string, meer: string]> = {
  nl: ['zwarte bak', 'zwarte bakken'],
  en: ['black container', 'black containers'],
  es: ['recipiente negro', 'recipientes negros'],
};

type Vertaal = (eenheid: string | null | undefined) => string;
const zelf: Vertaal = (e) => (e ?? '').trim();

/** Naam van de eenheid op een keuzeknop; nooit 'batch'. */
export function mepEenheidNaam(eenheid: string | null | undefined, taal: MepTaal = 'nl', vertaal: Vertaal = zelf): string {
  if (isReceptEenheid(eenheid)) return RECEPT_NAAM[taal];
  if (isZwarteBakEenheid(eenheid)) return ZWARTE_BAK_NAAM[taal][0];
  return vertaal(eenheid);
}

/** "2 zwarte bakken", "½ zwarte bak", "2× het recept"; overige eenheden zoals voorheen. */
export function formatMepHoeveelheidMidsland(
  aantal: number | null | undefined,
  eenheid: string | null | undefined,
  taal: MepTaal = 'nl',
  vertaal: Vertaal = zelf,
): string | null {
  const recept = isReceptEenheid(eenheid);
  const zwart = isZwarteBakEenheid(eenheid);
  if (!recept && !zwart) return formatMepHoeveelheid(aantal, vertaal(eenheid));
  if (aantal == null) return null;
  const n = Number(aantal);
  if (!Number.isFinite(n)) return null;
  const getal = formatMepAantal(n);
  if (recept) return `${getal}× ${RECEPT_MAAL[taal]}`;
  // Nederlands: "1½ zwarte bak"; Engels en Spaans: meervoud boven de 1.
  const enkel = taal === 'nl' ? n < 2 : n <= 1;
  return `${getal} ${ZWARTE_BAK_NAAM[taal][enkel ? 0 : 1]}`;
}

/** Tekst voor het invoerveld Eenheid: 'batch' wordt 'recept', de rest blijft de bronwaarde. */
export function mepEenheidInvoer(bron?: string | null): string {
  return isReceptEenheid(bron) ? 'recept' : (bron ?? '');
}

/**
 * Waarde om op te slaan. Wissel je niet van eenheid, dan blijft de bestaande bronwaarde exact staan
 * ('batch', 'Recept'); een nieuw gekozen recept wordt 'batch', een nieuwe zwarte bak 'zwarte bak'.
 */
export function mepEenheidOpslaan(invoer: string | null | undefined, bron?: string | null): string | null {
  const s = (invoer ?? '').trim();
  if (!s) return null;
  if (isReceptEenheid(s)) return isReceptEenheid(bron) ? (bron as string) : MEP_RECEPT_BRON;
  if (isZwarteBakEenheid(s)) return isZwarteBakEenheid(bron) ? (bron as string) : MEP_ZWARTE_BAK;
  return s;
}

/** Schrijfwijzen die koks gebruiken → de eenheid die we opslaan. */
const SYNONIEMEN: Record<string, string> = {
  st: 'stuks',
  stuk: 'stuks',
  stuks: 'stuks',
  g: 'gram',
  gr: 'gram',
  gram: 'gram',
  kg: 'kg',
  kilo: 'kg',
  "kilo's": 'kg',
  l: 'liter',
  ltr: 'liter',
  liter: 'liter',
  bak: 'bak',
  bakken: 'bak',
};

const EENHEID_PATROON = Object.keys(SYNONIEMEN)
  .sort((a, b) => b.length - a.length)
  .join('|');

const GETAL = String.raw`\d+(?:[.,]\d+)?`;
// "4 stuks" of een reeks als "4 a 5 stuks" / "4-5 stuks" / "4/5 stuks"
const MET_EENHEID = String.raw`(${GETAL})(?:\s*(?:a|à|-|\/|tot)\s*(${GETAL}))?\s*(${EENHEID_PATROON})\b`;
// "5x" of "x5" — zonder eenheid, dat zijn stuks
const MET_MAAL = String.raw`(?:(${GETAL})\s*x|x\s*(${GETAL}))`;

// Midsland: "2 zwarte bakken" en "2x het recept" / "2× recept"
const GETAL_HALF = String.raw`(${GETAL}|½)`;
const ZWART = String.raw`${GETAL_HALF}\s*zwarte\s+bak(?:ken)?\b`;
const MAAL_RECEPT = String.raw`${GETAL_HALF}\s*[x×]\s*(?:het\s+)?recept\b`;

export interface SplitsResultaat {
  /** De naam zonder aantal, getrimd en met hoofdletter. */
  titel: string;
  aantal: number | null;
  eenheid: string | null;
  /** True als er daadwerkelijk een aantal uit de naam is gehaald. */
  aangepast: boolean;
  /** True als er daarna nog een los getal in de naam staat. */
  losGetal: boolean;
}

function naarGetal(tekst: string) {
  return Number(tekst.replace(',', '.'));
}

function opschonen(tekst: string) {
  const schoon = tekst.replace(/\s+/g, ' ').replace(/^[\s·,-]+|[\s·,-]+$/g, '');
  return schoon.charAt(0).toUpperCase() + schoon.slice(1);
}

/**
 * Haalt een aantal + eenheid uit het begin of het eind van de tekst.
 * Een getal midden in de naam ("Saus nr 2") of een percentage ("Sap 100%")
 * blijft staan — daar is de kans op een terechte naam te groot.
 */
export function splitsAantalUitTitel(invoer: string, opties?: { midsland?: boolean }): SplitsResultaat {
  const tekst = invoer.trim();
  let rest = tekst;
  let aantal: number | null = null;
  let eenheid: string | null = null;

  const patronen: { re: RegExp; eenheidIndex: number; vast?: string }[] = [
    // Alleen Midsland: "2 zwarte bakken soep" en "soep 2x het recept". Staan vooraan, anders wordt "2x" stuks.
    ...(opties?.midsland
      ? [
          { re: new RegExp(String.raw`^${ZWART}\s+`, 'i'), eenheidIndex: -1, vast: MEP_ZWARTE_BAK },
          { re: new RegExp(String.raw`\s+${ZWART}$`, 'i'), eenheidIndex: -1, vast: MEP_ZWARTE_BAK },
          { re: new RegExp(String.raw`^${MAAL_RECEPT}\s+`, 'i'), eenheidIndex: -1, vast: MEP_RECEPT_BRON },
          { re: new RegExp(String.raw`\s+${MAAL_RECEPT}$`, 'i'), eenheidIndex: -1, vast: MEP_RECEPT_BRON },
        ]
      : []),
    { re: new RegExp(String.raw`^${MET_EENHEID}\s+`, 'i'), eenheidIndex: 3 },
    { re: new RegExp(String.raw`\s+${MET_EENHEID}$`, 'i'), eenheidIndex: 3 },
    { re: new RegExp(String.raw`^${MET_MAAL}\s+`, 'i'), eenheidIndex: 0 },
    { re: new RegExp(String.raw`\s+${MET_MAAL}$`, 'i'), eenheidIndex: 0 },
  ];

  for (const { re, eenheidIndex, vast } of patronen) {
    const m = rest.match(re);
    if (!m) continue;
    if (vast) {
      aantal = m[1] === '½' ? 0.5 : naarGetal(m[1]);
      eenheid = vast;
    } else if (eenheidIndex === 0) {
      aantal = naarGetal(m[1] ?? m[2]);
      eenheid = 'stuks';
    } else {
      // Bij een reeks ("4 a 5") de bovenkant aanhouden: dan kom je niet tekort.
      aantal = Math.max(naarGetal(m[1]), m[2] ? naarGetal(m[2]) : naarGetal(m[1]));
      eenheid = SYNONIEMEN[m[eenheidIndex].toLowerCase()] ?? null;
    }
    rest = rest.replace(re, ' ');
    break;
  }

  const titel = opschonen(rest);
  // Geen naam meer over (iemand typte alleen "4 stuks")? Dan laten we de tekst staan.
  if (!titel) {
    return { titel: opschonen(tekst), aantal: null, eenheid: null, aangepast: false, losGetal: false };
  }

  return {
    titel,
    aantal,
    eenheid,
    aangepast: aantal != null,
    losGetal: /(^|\s)\d+(?:[.,]\d+)?(\s|$)/.test(titel),
  };
}
