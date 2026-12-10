import { createClient } from 'npm:@supabase/supabase-js@2'
import { ACTIEF, type Opslag, type Rij, type Status } from './logica.ts'

export function supabaseOpslag(): Opslag {
  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
    auth: { persistSession: false },
  })
  const t = () => db.from('zebra_testetiket')
  return {
    async haal(id) {
      const { data } = await t().select('*').eq('request_id', id).maybeSingle()
      return (data as Rij) ?? null
    },
    async voegToe(id, verlooptOp) {
      const { error } = await t().insert({ request_id: id, verloopt_op: verlooptOp })
      if (!error) return 'ok'
      if (error.code !== '23505') throw new Error('opslag_fout')
      const { data } = await t().select('request_id').eq('request_id', id).maybeSingle()
      return data ? 'bestaat' : 'bezet'
    },
    async zet(id, van, naar, extra = {}) {
      const { data, error } = await t()
        .update({ ...extra, status: naar, bijgewerkt_op: new Date().toISOString() })
        .eq('request_id', id).in('status', van).select('request_id')
      return !error && (data?.length ?? 0) === 1
    },
    async eersteMetStatus(status: Status, nuIso) {
      const { data } = await t().select('request_id').eq('status', status).gt('verloopt_op', nuIso).limit(1)
      return data?.[0]?.request_id ?? null
    },
    async ruimOp(nuIso) {
      const nu = new Date().toISOString()
      const voor = ACTIEF.filter((s) => s !== 'verzenden')
      await t().update({ status: 'verlopen', bijgewerkt_op: nu }).in('status', voor).lte('verloopt_op', nuIso)
      await t().update({ status: 'onzeker', reden: 'verlopen_tijdens_verzenden', bijgewerkt_op: nu }).eq('status', 'verzenden').lte('verloopt_op', nuIso)
    },
  }
}
