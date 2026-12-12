// Weergavegroepen voor de vaste Midsland-keukenlijsten: kant → kop. Alleen presentatie; category, kop en kant in de opslag blijven ongewijzigd.
export type KeukenTaal = 'nl' | 'en' | 'es';

export const keukenTaal = (taal?: string | null): KeukenTaal => (taal === 'en' ? 'en' : taal === 'es' ? 'es' : 'nl');

export const kies = (taal: KeukenTaal, nl?: string | null, en?: string | null, es?: string | null) =>
  (taal === 'en' ? en : taal === 'es' ? es : nl)?.trim() || nl || '';

export const KANT_VOLGORDE = ['warm', 'koud'] as const;
const KANTEN: Record<string, Record<KeukenTaal, string>> = {
  warm: { nl: 'Warme kant', en: 'Hot side', es: 'Lado caliente' },
  koud: { nl: 'Koude kant', en: 'Cold side', es: 'Lado frío' },
};
export const kantLabel = (kant: string, taal: KeukenTaal) => KANTEN[kant]?.[taal] ?? kant;

const KEUZE_SLEUTEL = 'keuken_sluit_kant';
export function leesKantKeuze(opslag: Pick<Storage, 'getItem'> | undefined = typeof window !== 'undefined' ? window.localStorage : undefined): string {
  return opslag?.getItem(KEUZE_SLEUTEL) === 'koud' ? 'koud' : 'warm';
}
export function bewaarKantKeuze(kant: string): void {
  if (typeof window !== 'undefined') window.localStorage.setItem(KEUZE_SLEUTEL, kant);
}

export type KopRij = {
  id: string; kop?: string | null; kop_en?: string | null; kop_es?: string | null; kant?: string | null;
  category?: string | null; sort_order?: number | null;
};
export type KopGroep<T> = {
  /** Unieke weergavesleutel; nooit opslaan als category. */
  sleutel: string; kant: string | null;
  /** true = groep uit kop (vaste keukentaak); false = echte opgeslagen category (eigen taken). */
  uitKop: boolean; category: string | null; rij: T | null; taken: T[];
};

/** Kop-groepen in bronvolgorde (per kant apart, identieke kopnamen mengen niet), daarna de echte categorieën voor eigen taken. */
export function kopGroepen<T extends KopRij>(taken: T[], vasteCategorieen: string[] = []): KopGroep<T>[] {
  const gesorteerd = [...taken].sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));
  const uitKop = new Map<string, KopGroep<T>>();
  const eigen = new Map<string, KopGroep<T>>();
  for (const c of vasteCategorieen) eigen.set(c, { sleutel: c, kant: null, uitKop: false, category: c, rij: null, taken: [] });
  for (const t of gesorteerd) {
    if (t.kop?.trim()) {
      const sleutel = `kop|${t.kant ?? ''}|${t.kop}`;
      if (!uitKop.has(sleutel)) uitKop.set(sleutel, { sleutel, kant: t.kant ?? null, uitKop: true, category: null, rij: t, taken: [] });
      uitKop.get(sleutel)!.taken.push(t);
    } else {
      const c = t.category || 'Algemeen';
      if (!eigen.has(c)) eigen.set(c, { sleutel: c, kant: null, uitKop: false, category: c, rij: null, taken: [] });
      eigen.get(c)!.taken.push(t);
    }
  }
  const kantRang = (k: string | null) => (k ? KANT_VOLGORDE.indexOf(k as 'warm') : -1);
  return [...[...uitKop.values()].sort((a, b) => kantRang(a.kant) - kantRang(b.kant)), ...eigen.values()];
}

/** Kanten die in deze groepen voorkomen, in vaste volgorde, met aantal taken. */
export function kantTellers<T extends KopRij>(groepen: KopGroep<T>[]): { kant: string; aantal: number; koppen: number }[] {
  const kanten = [...new Set(groepen.filter(g => g.kant).map(g => g.kant as string))]
    .sort((a, b) => KANT_VOLGORDE.indexOf(a as 'warm') - KANT_VOLGORDE.indexOf(b as 'warm'));
  return kanten.map(kant => {
    const eigen = groepen.filter(g => g.kant === kant);
    return { kant, aantal: eigen.reduce((n, g) => n + g.taken.length, 0), koppen: eigen.length };
  });
}

/** Nieuwe volgorde binnen één groep: dezelfde sort_order-waarden worden herverdeeld, zodat andere groepen en kanten niet verschuiven. */
export function herordenBinnenGroep<T extends KopRij>(taken: T[], actiefId: string, overId: string | null): { id: string; sort_order: number }[] {
  const waarden = taken.map(t => t.sort_order ?? 0).sort((a, b) => a - b);
  const zonder = taken.filter(t => t.id !== actiefId);
  const actief = taken.find(t => t.id === actiefId);
  if (!actief) return [];
  const oud = taken.findIndex(t => t.id === actiefId);
  let doel = overId ? taken.findIndex(t => t.id === overId) : zonder.length;
  if (doel < 0) doel = zonder.length;
  if (doel === oud) return [];
  zonder.splice(Math.min(doel, zonder.length), 0, actief);
  return zonder.map((t, i) => ({ id: t.id, sort_order: waarden[i] })).filter((u, i) => u.sort_order !== (zonder[i].sort_order ?? 0));
}
