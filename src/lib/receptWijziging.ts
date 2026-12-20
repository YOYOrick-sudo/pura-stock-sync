import type { Ingredient, Recipe } from '@/hooks/useRecipes';

export type ReceptBron = { recipe: Recipe; ingredients: Ingredient[] };
export type ReceptFormulier = {
  name: string;
  category: string;
  type: Recipe['type'];
  porties: string;
  arbeidMinuten: string;
  thtDagen: string;
  bereiding: string;
  ingredients: Ingredient[];
};

export function legeRegel(sort_order: number): Ingredient {
  return { id: crypto.randomUUID(), naam: '', hoeveelheid: '', eenheid: null, ingredient_id: null, sort_order };
}

export function formulierVan(bron?: ReceptBron): ReceptFormulier {
  const r = bron?.recipe;
  return {
    name: r?.name ?? '',
    category: r?.category ?? '',
    type: r?.type ?? 'gerecht',
    porties: String(r?.porties ?? ''),
    arbeidMinuten: String(r?.arbeid_minuten ?? ''),
    thtDagen: String(r?.tht_dagen ?? 3),
    bereiding: r?.bereiding ?? '',
    ingredients: bron?.ingredients.length
      ? bron.ingredients.map(({ id, naam, hoeveelheid, eenheid, ingredient_id, sort_order }) =>
          ({ id, naam, hoeveelheid: hoeveelheid ?? '', eenheid, ingredient_id, sort_order }))
      : [legeRegel(0)],
  };
}

export function receptFout(f: ReceptFormulier, basis: ReceptFormulier) {
  if (!f.name.trim()) return 'naam';
  if (f.ingredients.some(r => !r.naam.trim() && (r.hoeveelheid.trim() || r.eenheid))) return 'ingredient';
  const getal = (s: string, min: number, max = 2147483647) =>
    /^\d+$/.test(s) && Number(s) >= min && Number(s) <= max;
  if (f.porties && !getal(f.porties, 1)) return 'porties';
  if (f.arbeidMinuten && !getal(f.arbeidMinuten, 0)) return 'minuten';
  // Bestaande uitzonderingen (bv. 90 dagen) blijven staan als alleen een ander veld verandert.
  if (f.thtDagen !== basis.thtDagen && !getal(f.thtDagen, 1, 30)) return 'dagen';
  return null;
}

function velden(f: ReceptFormulier) {
  return {
    name: f.name.trim(), category: f.category.trim(), type: f.type, bereiding: f.bereiding,
    porties: f.porties ? Number(f.porties) : null,
    arbeid_minuten: f.arbeidMinuten ? Number(f.arbeidMinuten) : null,
    tht_dagen: Number(f.thtDagen),
  };
}

function regels(f: ReceptFormulier) {
  return f.ingredients.filter(r => r.naam.trim()).map(r => ({
    id: r.id!, naam: r.naam.trim(), hoeveelheid: r.hoeveelheid.trim() || null,
    eenheid: r.eenheid?.trim() || null, ingredient_id: r.ingredient_id ?? null, sort_order: r.sort_order,
  }));
}

function verschil<T extends object>(oud: T, nieuw: T) {
  const patch: Partial<T> = {};
  for (const k of Object.keys(nieuw) as (keyof T)[]) {
    if (oud[k] !== nieuw[k]) patch[k] = nieuw[k];
  }
  return patch;
}

export function receptWijziging(basis: ReceptFormulier, nu: ReceptFormulier) {
  const recept = verschil(velden(basis), velden(nu));
  const oud = new Map(regels(basis).map(r => [r.id, r]));
  const nieuw: ReturnType<typeof regels> = [];
  const gewijzigd: { id: string; patch: Partial<(typeof nieuw)[number]> }[] = [];
  for (const r of regels(nu)) {
    const vorige = oud.get(r.id);
    if (!vorige) nieuw.push(r);
    else {
      const patch = verschil(vorige, r);
      if (Object.keys(patch).length) gewijzigd.push({ id: r.id, patch });
      oud.delete(r.id);
    }
  }
  const verwijderd = Array.from(oud.keys());
  if (!Object.keys(recept).length && !nieuw.length && !gewijzigd.length && !verwijderd.length) return null;
  return { recept, nieuw, gewijzigd, verwijderd };
}

export type ReceptWijziging = NonNullable<ReturnType<typeof receptWijziging>>;
