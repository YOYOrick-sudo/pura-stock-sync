import { createClient, type SupabaseClient } from 'https://esm.sh/@supabase/supabase-js@2.45.0';
import { FRACTION_LABEL, LOCATIONS, SOURCE_LABEL } from './planning.ts';
import { genereer, type Opslag } from './verwerk.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-waste-tasks-token',
};

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}


function nlDate(offsetDays = 0): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Amsterdam',
    year: 'numeric', month: '2-digit', day: '2-digit',
  }).format(new Date(Date.now() + offsetDays * 86400000));
}

let cachedToken: string | null = null;
async function loadToken(client: SupabaseClient<any, any, any>): Promise<string> {
  if (cachedToken) return cachedToken;
  const { data, error } = await client.rpc('get_waste_tasks_token');
  if (error || !data) throw new Error('token_unavailable');
  cachedToken = data as string;
  return cachedToken;
}

// Opslag voor genereer(): elke fout wordt gegooid, nooit stil overgeslagen.
function opslag(db: SupabaseClient<any, any, any>): Opslag {
  return {
    async pickupsZonderTaak(loc, kolom, van, tot) {
      const { data, error } = await db.from('waste_pickups')
        .select('id, pickup_date, source, fraction')
        .eq('location', loc).gte('pickup_date', van).lte('pickup_date', tot).is(kolom, null)
        .order('pickup_date').order('id');
      if (error) throw new Error(error.message);
      return data ?? [];
    },
    async pickups(loc, van, tot) {
      const { data, error } = await db.from('waste_pickups')
        .select('id, pickup_date, source, fraction, tussen_task_id')
        .eq('location', loc).gte('pickup_date', van).lte('pickup_date', tot)
        .order('pickup_date').order('id');
      if (error) throw new Error(error.message);
      return data ?? [];
    },
    async vindTaak(t) {
      const { data, error } = await db.from('foh_tasks').select('id')
        .eq('location', t.location).eq('due_date', t.due_date).eq('phase', t.phase)
        .eq('title', t.title).eq('description', t.description)
        .order('created_at').limit(1);
      if (error) throw new Error(error.message);
      return data?.[0]?.id ?? null;
    },
    async maakTaak(t) {
      const { data, error } = await db.from('foh_tasks').insert(t).select('id').single();
      if (error || !data) throw new Error(error?.message ?? 'taak niet aangemaakt');
      return data.id;
    },
    async koppel(pickupId, kolom, taskId) {
      const { data, error } = await db.from('waste_pickups').update({ [kolom]: taskId })
        .eq('id', pickupId).is(kolom, null).select('id');
      if (error) throw new Error(error.message);
      return (data ?? []).length === 1;
    },
    async archiveerTaak(taskId) {
      const { error } = await db.from('foh_tasks').update({ archived: true }).eq('id', taskId);
      if (error) throw new Error(error.message);
    },
  };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
  );

  let expected = '';
  try {
    expected = await loadToken(supabase);
  } catch {
    return new Response(JSON.stringify({ error: 'server_misconfigured' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
  const provided = req.headers.get('x-waste-tasks-token') ?? '';
  if (!provided || !timingSafeEqual(expected, provided)) {
    return new Response(JSON.stringify({ error: 'unauthorized' }), {
      status: 401,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }



  const today = nlDate(0);
  const result: Record<string, unknown> = { today, locations: {} as Record<string, unknown> };

  try {
    const body = await req.json().catch(() => ({}));
    const mode = body?.mode ?? 'generate';

    if (mode === 'generate') {
      const { locations, fouten } = await genereer(opslag(supabase), today);
      result.locations = locations;
      if (fouten.length) {
        console.error('generate-waste-tasks fouten', JSON.stringify(fouten));
        return new Response(JSON.stringify({ ok: false, ...result, fouten }), {
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
    }

    for (const loc of LOCATIONS) {
      if (mode !== 'escalate') break;
      const locResult: Record<string, unknown> = {};

      if (mode === 'escalate') {
        const tomorrow = nlDate(1);
        const { data: open } = await supabase
          .from('waste_pickups')
          .select('id, source, fraction, sluit_task_id, foh_tasks:sluit_task_id(completed)')
          .eq('location', loc)
          .eq('pickup_date', tomorrow)
          .not('sluit_task_id', 'is', null)
          .is('escalation_sent_at', null);

        const escalated: string[] = [];
        for (const p of open ?? []) {
          const completed = (p as any).foh_tasks?.completed;
          if (completed) continue;

          const { data: roles } = await supabase
            .from('user_roles')
            .select('user_id')
            .eq('location', loc)
            .in('role', ['manager', 'owner', 'admin'])
            .eq('is_active', true);

          const label = `${SOURCE_LABEL[p.source as keyof typeof SOURCE_LABEL]} ${FRACTION_LABEL[p.fraction as keyof typeof FRACTION_LABEL]}`;
          const notifs = (roles ?? []).map((r) => ({
            user_id: r.user_id,
            location: loc,
            title: '⚠️ Container niet aan de weg gezet',
            message: `${label} wordt morgen opgehaald — controleer vóór 7:00 of de container buiten staat.`,
            link: '/taken-bediening',
          }));
          if (notifs.length) await supabase.from('notifications').insert(notifs);

          await supabase.from('waste_pickups').update({ escalation_sent_at: new Date().toISOString() }).eq('id', p.id);
          escalated.push(p.id);
        }
        locResult.escalated = escalated;
      }

      (result.locations as Record<string, unknown>)[loc] = locResult;
    }

    return new Response(JSON.stringify({ ok: true, ...result }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (e) {
    return new Response(JSON.stringify({ ok: false, error: String(e) }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
