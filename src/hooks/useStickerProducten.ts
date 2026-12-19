import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { metHerstel } from '@/lib/appWake';
import { allesOphalen } from '@/lib/pagineer';
import { registreerStickerGebruik } from '@/lib/stickerPrint';
import { useUserLocation } from '@/contexts/UserLocationContext';
import {
  buildStickerZpl,
  buildStickerOmschrijving,
  type StickerLabelInput,
  type StickerType,
} from '@/lib/labelZpl';

export interface StickerProduct {
  id: string;
  naam: string;
  laatst_type: StickerType | null;
  laatst_tht_dagen: number | null;
  keer_geprint: number;
}

function useDebounced<T>(value: T, delay = 200): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}

export function useStickerSuggesties(term: string) {
  const q = useDebounced(term.trim(), 200);
  const { userLocation } = useUserLocation();
  return useQuery({
    queryKey: ['sticker-suggesties', userLocation, q.toLowerCase()],
    enabled: !!userLocation,
    queryFn: async () => {
      let query = supabase
        .from('sticker_producten')
        .select('id, naam, laatst_type, laatst_tht_dagen, keer_geprint')
        .order('keer_geprint', { ascending: false })
        .limit(8);
      if (userLocation !== 'West') query = query.eq('vestiging', userLocation);
      if (q.length >= 1) {
        query = query.ilike('naam', `%${q}%`);
      }
      const { data, error } = await query;
      if (error) throw error;
      const eigen = (data ?? []) as StickerProduct[];
      if (userLocation !== 'Midsland' || q.length < 2) return eigen;
      const { data: recepten, error: rErr } = await supabase
        .from('recipes')
        .select('id, name, tht_dagen')
        .eq('is_gearchiveerd', false)
        .ilike('name', `%${q}%`)
        .order('name')
        .limit(8);
      if (rErr) return eigen;
      const bekend = new Set(eigen.map((p) => p.naam.toLowerCase()));
      const extra: StickerProduct[] = (recepten ?? [])
        .filter((r) => !bekend.has(r.name.toLowerCase()))
        .map((r) => ({ id: `recept:${r.id}`, naam: r.name, laatst_type: 'bereid', laatst_tht_dagen: r.tht_dagen ?? null, keer_geprint: 0 }));
      return [...eigen, ...extra];
    },
  });
}

export function useTopStickerProducten(limit: number | 'alle' = 9) {
  const { userLocation } = useUserLocation();
  return useQuery({
    queryKey: ['sticker-top', userLocation, limit],
    enabled: !!userLocation,
    queryFn: async () => {
      const producten = () => supabase
        .from('sticker_producten')
        .select('id, naam, laatst_type, laatst_tht_dagen, keer_geprint')
        .order('keer_geprint', { ascending: false });
      if (limit === 'alle') {
        return allesOphalen(async (van, tot) => {
          // Ook bij gelijke aantallen blijft de paginavolgorde eenduidig.
          const { data, error } = await producten()
            .eq('vestiging', userLocation)
            .order('laatst_geprint', { ascending: false })
            .order('id')
            .range(van, tot);
          if (error) throw error;
          return (data ?? []) as StickerProduct[];
        });
      }
      let query = producten().limit(limit);
      if (userLocation !== 'West') query = query.eq('vestiging', userLocation);
      const { data, error } = await query;
      if (error) throw error;
      return (data ?? []) as StickerProduct[];
    },
    staleTime: 30_000,
  });
}

export interface CreateStickerJobInput extends StickerLabelInput {
  tht_dagen?: number | null;
  aantal?: number;
  /** Waar de sticker vandaan komt: snel_printen | mep */
  bron?: string;
}

export function useCreateStickerPrintJob() {
  const qc = useQueryClient();
  const { userLocation } = useUserLocation();
  return useMutation({
    // Een printopdracht is niet idempotent. De globale retry in App.tsx
    // zou na een fout dezelfde sticker opnieuw in de wachtrij zetten.
    retry: false,
    mutationFn: async (input: CreateStickerJobInput) => {
      const zpl = buildStickerZpl(input);
      const label_omschrijving = buildStickerOmschrijving(input);
      const n = Math.max(1, Math.min(50, input.aantal ?? 1));

      const rows = Array.from({ length: n }, () => ({
        recipe_id: null,
        zpl,
        label_omschrijving,
        vestiging: userLocation || null,
        bron: input.bron ?? 'snel_printen',
      }));
      const { error: jobErr } = await metHerstel(() =>
        supabase.from(userLocation === 'Midsland' ? 'midsland_print_jobs' : 'print_jobs').insert(rows),
      );
      if (jobErr) throw jobErr;
      if (userLocation !== 'West' && userLocation !== 'Midsland') return { count: n };

      // De sticker staat al in de wachtrij. Een mislukte telstap mag de
      // mutatie niet laten falen, anders wordt de printopdracht herhaald.
      try {
        await registreerStickerGebruik(input.type, (type) => {
          const velden = { _naam: input.naam, _type: type, _tht: input.type === 'vrij' ? null : (input.tht_dagen ?? null) };
          return metHerstel(() => userLocation === 'West'
            ? supabase.rpc('sticker_producten_bump', velden)
            : supabase.rpc('sticker_producten_bump_vestiging', { ...velden, _vestiging: userLocation }));
        });
      } catch (fout) {
        console.warn('Stickerregistratie mislukt', fout);
      }

      return { count: n };
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['sticker-suggesties'] });
      qc.invalidateQueries({ queryKey: ['sticker-top'] });
    },
  });
}
