// Afvaltaken van de Foodbar (door generate-waste-tasks aangemaakt): onderaan de lijst en
// vaste EN/ES-weergave. De Nederlandse titel blijft de bron; onbekende tekst geeft null.

export const AFVAL_CATEGORIE = 'Afval';
type Taal = 'en' | 'es';

const CATEGORIE: Record<Taal, string> = { en: 'Waste', es: 'Residuos' };
const BRON: Record<string, Record<Taal, string>> = {
  'TST (grote)': { en: 'TST (large)', es: 'TST (grande)' },
  'Gemeente': { en: 'Council', es: 'Ayuntamiento' },
};
const FRACTIE: Record<string, Record<Taal, string>> = {
  'Restafval': { en: 'general waste', es: 'restos' },
  'GFT': { en: 'food and garden waste', es: 'orgánico' },
  'Papier': { en: 'paper', es: 'papel' },
  'Glas': { en: 'glass', es: 'vidrio' },
  'Klein tuinafval': { en: 'small garden waste', es: 'restos de jardín' },
};

function soort(label: string, taal: Taal): string | null {
  for (const [bron, b] of Object.entries(BRON)) {
    if (!label.startsWith(`${bron} `)) continue;
    const f = FRACTIE[label.slice(bron.length + 1)];
    return f ? `${b[taal]} ${f[taal]}` : null;
  }
  return null;
}

const DATUM = '(\\d{4}-\\d{2}-\\d{2})';
const VORMEN: { nl: RegExp; label?: boolean; en: (x: string) => string; es: (x: string) => string }[] = [
  { nl: /^🗑️ (.+)-container aan de weg zetten$/u, label: true,
    en: (x) => `🗑️ Put the ${x} bin out at the road`, es: (x) => `🗑️ Sacar el contenedor de ${x} a la calle` },
  { nl: /^♻️ (.+)-container terughalen – pas als hij leeg is$/u, label: true,
    en: (x) => `♻️ Bring the ${x} bin back in – only once it is empty`,
    es: (x) => `♻️ Recoger el contenedor de ${x} – solo cuando esté vacío` },
  { nl: /^♻️ Lege (.+)-container ophalen$/u, label: true,
    en: (x) => `♻️ Bring the empty ${x} bin back in`, es: (x) => `♻️ Recoger el contenedor vacío de ${x}` },
  { nl: new RegExp(`^Container wordt opgehaald op ${DATUM}$`),
    en: (d) => `Bin is collected on ${d}`, es: (d) => `El contenedor se recoge el ${d}` },
  { nl: new RegExp(`^Lediging gepland op ${DATUM}\\. Nog vol\\? Laat hem staan en haal hem later vandaag terug\\.$`),
    en: (d) => `Collection planned on ${d}. Still full? Leave it and bring it back in later today.`,
    es: (d) => `Recogida prevista el ${d}. ¿Sigue lleno? Déjalo y recógelo más tarde hoy.` },
  { nl: /^(Container terug van straat halen)$/,
    en: () => 'Bring the bin back in from the street', es: () => 'Recoger el contenedor de la calle' },
];

/** Hoort deze titel bij een automatische afvaltaak? */
export function isAfvalTaakTitel(titel: string | null | undefined): boolean {
  return !!titel && VORMEN.some((v) => v.label && v.nl.test(titel));
}

/** Vaste vertaling van titel of omschrijving van een afvaltaak; null = geen afvaltekst of Nederlands. */
export function afvalTaakTekst(tekst: string | null | undefined, taal: string): string | null {
  if (!tekst || (taal !== 'en' && taal !== 'es')) return null;
  for (const v of VORMEN) {
    const m = v.nl.exec(tekst);
    if (!m) continue;
    const x = v.label ? soort(m[1], taal) : m[1];
    return x === null ? null : v[taal](x);
  }
  return null;
}

export function afvalCategorieLabel(taal: string): string {
  return taal === 'en' || taal === 'es' ? CATEGORIE[taal] : AFVAL_CATEGORIE;
}

/** Zet de afvalcategorie achteraan; de overige volgorde blijft gelijk. */
export function afvalLaatst<T>(groepen: Record<string, T>): Record<string, T> {
  if (!(AFVAL_CATEGORIE in groepen)) return groepen;
  const { [AFVAL_CATEGORIE]: afval, ...rest } = groepen;
  return { ...rest, [AFVAL_CATEGORIE]: afval } as Record<string, T>;
}
