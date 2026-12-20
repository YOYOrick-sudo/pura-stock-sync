import { supabase } from '@/integrations/supabase/client';
import type { Database } from '@/integrations/supabase/types';
import type { ReceptWijziging } from './receptWijziging';
import { withTimeout } from './withTimeout';

export class ReceptConflict extends Error {}
type Regel = Database['public']['Tables']['recept_ingredienten']['Update'];

// De keten gebruikt ook de numerieke hoeveelheid en de koppeling met de eenheid.
// Laat handmatige correcties staan zolang het betreffende bronveld niet wijzigt.
function aanvullen(r: Regel, codes: Map<string, string>): Regel {
  const uit = { ...r };
  if ('hoeveelheid' in r) {
    const getal = r.hoeveelheid?.replace(',', '.');
    uit.hoeveelheid_num = getal && /^\d+(\.\d+)?$/.test(getal) && Number.isFinite(Number(getal))
      ? Number(getal) : null;
  }
  if ('eenheid' in r) uit.eenheid_id = codes.get(r.eenheid ?? '') ?? null;
  return uit;
}

export async function schrijfRecept(id: string, gebruiker: string, versie: string, volgende: string, delta: ReceptWijziging) {
  const { data: { session } } = await withTimeout(supabase.auth.getSession(), 8000);
  if (session?.user.id !== gebruiker) throw new Error('Andere sessie');
  const controller = new AbortController();
  const signaal = controller.signal;
  const timer = setTimeout(() => controller.abort(), 20_000);
  try {
    const codes = new Map<string, string>();
    if (delta.nieuw.some(r => r.eenheid) || delta.gewijzigd.some(r => r.patch.eenheid)) {
      const { data, error } = await supabase.from('eenheden').select('id, code').is('deleted_at', null).abortSignal(signaal);
      if (error) throw error;
      for (const e of data) codes.set(e.code, e.id);
    }

    // Eerst de versie claimen. Een oude iPad mag het werk van een andere kok niet overschrijven.
    const { data, error } = await supabase.from('recipes')
      .update({ ...delta.recept, updated_at: volgende })
      .eq('id', id).eq('is_gearchiveerd', false).eq('updated_at', versie)
      .select('updated_at').abortSignal(signaal);
    if (error) throw error;
    if (data?.length !== 1) throw new ReceptConflict();

    // Geen delete + insert van het hele recept. Behoud regel-ID's en niet-bewerkte velden.
    if (delta.nieuw.length) {
      const { data, error } = await supabase.from('recept_ingredienten')
        .insert(delta.nieuw.map(r => ({ ...r, ...aanvullen(r, codes), recept_id: id })))
        .select('id').abortSignal(signaal);
      if (error) throw error;
      if (data?.length !== delta.nieuw.length) throw new ReceptConflict();
    }
    for (const regel of delta.gewijzigd) {
      const { data, error } = await supabase.from('recept_ingredienten')
        .update(aanvullen(regel.patch, codes)).eq('recept_id', id).eq('id', regel.id)
        .select('id').abortSignal(signaal);
      if (error) throw error;
      if (data?.length !== 1) throw new ReceptConflict();
    }
    if (delta.verwijderd.length) {
      const { data, error } = await supabase.from('recept_ingredienten')
        .delete().eq('recept_id', id).in('id', delta.verwijderd)
        .select('id').abortSignal(signaal);
      if (error) throw error;
      if (data?.length !== delta.verwijderd.length) throw new ReceptConflict();
    }
    return data[0].updated_at!;
  } finally {
    clearTimeout(timer);
  }
}

// Na verbindingsverlies kan de server al een deel hebben ontvangen. Lees vóór herhalen
// de echte stand in één verzoek, zodat een reeds ingevoerde regel nooit dubbel wordt aangemaakt.
export async function leesReceptOpnieuw(id: string) {
  const { data, error } = await supabase.from('recipes')
    .select('*, ingredients:recept_ingredienten(*)').eq('id', id).eq('is_gearchiveerd', false)
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new ReceptConflict();
  const { ingredients, ...recipe } = data;
  return { recipe: { ...recipe, type: recipe.type as 'gerecht' | 'halffabricaat' }, ingredients: ingredients.sort((a, b) => a.sort_order - b.sort_order) };
}
