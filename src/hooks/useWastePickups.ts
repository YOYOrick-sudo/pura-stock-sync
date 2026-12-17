import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { afvalBlokBereik, vandaagAmsterdam } from '@/lib/afvalBlok';

export type WasteSource = 'tst' | 'gemeente';
export type WasteFraction = 'restafval' | 'gft' | 'papier' | 'glas' | 'klein_tuinafval';

const SUPPORTED_LOCATIONS = ['Midsland', 'West'];

export interface WastePickup {
  id: string;
  pickup_date: string;
  source: WasteSource;
  fraction: WasteFraction;
  location: string;
  sluit_task_id: string | null;
  tussen_task_id: string | null;
  acknowledged_at: string | null;
  acknowledged_by: string | null;
  acknowledged_reason: string | null;
  sluit_completed?: boolean;
}

export function useWastePickups(location: string | null, weekOffset: number = 0) {
  const qc = useQueryClient();
  // Vast bereik per blok van 8 weken: bladeren binnen een blok vraagt niets opnieuw op
  // en elke week van het blok zit erin, ook over de jaarwisseling.
  const { van, tot } = afvalBlokBereik(vandaagAmsterdam(), weekOffset);

  useEffect(() => {
    if (!location || !SUPPORTED_LOCATIONS.includes(location)) return;
    const ch = supabase
      .channel(`waste-pickups-rt-${location}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'waste_pickups' }, () => {
        qc.invalidateQueries({ queryKey: ['waste-pickups', location] });
      })
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'foh_tasks' }, () => {
        qc.invalidateQueries({ queryKey: ['waste-pickups', location] });
      })
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [location, qc]);

  return useQuery({
    queryKey: ['waste-pickups', location, van, tot],
    enabled: !!location && SUPPORTED_LOCATIONS.includes(location),
    queryFn: async () => {
      const { data: pickups, error } = await supabase
        .from('waste_pickups')
        .select('*')
        .eq('location', location!)
        .gte('pickup_date', van)
        .lte('pickup_date', tot)
        .order('pickup_date', { ascending: true })
        .order('id', { ascending: true });
      if (error) throw error;

      const taskIds = (pickups ?? [])
        .map((p) => p.sluit_task_id)
        .filter((x): x is string => !!x);

      let taskMap = new Map<string, boolean>();
      if (taskIds.length) {
        const { data: tasks, error: taakFout } = await supabase
          .from('foh_tasks')
          .select('id, completed')
          .in('id', taskIds);
        if (taakFout) throw taakFout;
        taskMap = new Map((tasks ?? []).map((t) => [t.id, t.completed]));
      }

      return (pickups ?? []).map((p) => ({
        ...p,
        // Geen taak of een taak die niet is gevonden houdt de status onbekend (undefined):
        // alleen een aantoonbaar open sluittaak (false) mag later als gemist gelden.
        sluit_completed: p.sluit_task_id ? taskMap.get(p.sluit_task_id) : undefined,
      })) as WastePickup[];
    },
  });
}
