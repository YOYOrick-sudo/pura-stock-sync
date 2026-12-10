// Geïsoleerde simulatie: in-memory opslag + nagebootste printer. Raakt geen database of echte printer.
import { assert, assertEquals } from 'jsr:@std/assert@1'
import { ACTIEF, isZd411d, type Opslag, RAW_PROTOCOL, type Rij, TEST_ZPL, ZEBRA_PROTOCOL } from './logica.ts'
import { maakHandler } from './index.ts'

function geheugen(): Opslag & { rijen: Map<string, Rij> } {
  const rijen = new Map<string, Rij>()
  return {
    rijen,
    async haal(id) { return rijen.get(id) ?? null },
    async voegToe(id, v) {
      if (rijen.has(id)) return 'bestaat'
      if ([...rijen.values()].some((r) => ACTIEF.includes(r.status))) return 'bezet'
      const nu = new Date().toISOString()
      rijen.set(id, { request_id: id, status: 'aangevraagd', aangevraagd_op: nu, verloopt_op: v, bijgewerkt_op: nu, model: null, model_ok: null, mac_ok: null, reden: null })
      return 'ok'
    },
    async zet(id, van, naar, extra = {}) {
      const r = rijen.get(id)
      if (!r || !van.includes(r.status)) return false
      rijen.set(id, { ...r, ...extra, status: naar }); return true
    },
    async eersteMetStatus(s, nu) { return [...rijen.values()].find((r) => r.status === s && r.verloopt_op > nu)?.request_id ?? null },
    async ruimOp(nu) {
      for (const r of rijen.values()) if (ACTIEF.includes(r.status) && r.verloopt_op <= nu) r.status = r.status === 'verzenden' ? 'onzeker' : 'verlopen'
    },
  }
}

Deno.env.set('ZEBRA_WEBLINK_TOKEN', 'proeftoken-simulatie')
const enc = new TextEncoder(), dec = new TextDecoder()

async function opzet() {
  const opslag = geheugen()
  const server = Deno.serve({ port: 0, onListen() {} }, maakHandler(() => opslag))
  const base = `http://localhost:${server.addr.port}/`
  const api = (body: unknown, token = 'proeftoken-simulatie') =>
    fetch(base, { method: 'POST', headers: { 'x-zebra-token': token, 'content-type': 'application/json' }, body: JSON.stringify(body) })
      .then(async (r) => ({ http: r.status, body: await r.json() }))
  return { opslag, server, base, api }
}

/** Nagebootste printer: hoofdkanaal + raw-kanaal(len) op verzoek. */
function printer(base: string, ident: { product: string; mac: string }, rawPerOpen = 1) {
  const ws = base.replace('http', 'ws') + '?token=proeftoken-simulatie'
  const ontvangenZpl: string[] = []
  const sockets: WebSocket[] = []
  const hoofd = new WebSocket(ws, ZEBRA_PROTOCOL); hoofd.binaryType = 'arraybuffer'; sockets.push(hoofd)
  hoofd.onopen = () => hoofd.send(enc.encode(JSON.stringify({ discovery_b64: 'AAAA' })))
  hoofd.onmessage = (e) => {
    if (JSON.parse(dec.decode(e.data)).open !== RAW_PROTOCOL) return
    for (let i = 0; i < rawPerOpen; i++) {
      const raw = new WebSocket(ws, RAW_PROTOCOL); raw.binaryType = 'arraybuffer'; sockets.push(raw)
      raw.onopen = () => raw.send(enc.encode(JSON.stringify({ unique_id: 'X', channel_name: RAW_PROTOCOL, channel_id: String(i + 2) })))
      raw.onmessage = (m) => {
        const t = dec.decode(m.data)
        if (t.includes('device.product_name')) raw.send(enc.encode(`"${ident.product}"`))
        else if (t.includes('internal_wired.mac_addr')) raw.send(enc.encode(`"${ident.mac}"`))
        else if (t.startsWith('^XA')) ontvangenZpl.push(t)
      }
    }
  }
  return { ontvangenZpl, sluit: () => sockets.forEach((s) => { try { s.close() } catch { /**/ } }) }
}

async function wachtOp(fn: () => Promise<boolean>, ms = 15000) {
  const eind = Date.now() + ms
  while (Date.now() < eind) { if (await fn()) return; await new Promise((r) => setTimeout(r, 200)) }
  throw new Error('timeout')
}
const ID = '3f1c2b9e-6d4a-4c1e-9b7a-1a2b3c4d5e6f'
const ID2 = '7a8b9c0d-1e2f-4a3b-8c4d-5e6f7a8b9c0d'

Deno.test('modelherkenning', () => {
  assert(isZd411d('ZD411d')); assert(isZd411d('ZD411-203dpi DT')); assert(!isZd411d('ZD411t')); assert(!isZd411d('ZD421d')); assert(!isZd411d('ZD411-203dpi TT'))
})

Deno.test({ name: 'beheer: auth, validatie, idempotentie, één actieve test', sanitizeOps: false, sanitizeResources: false, fn: async () => {
  const { server, api } = await opzet()
  assertEquals((await api({ action: 'request_test', request_id: ID }, 'fout')).http, 401)
  assertEquals((await api({ action: 'request_test', request_id: 'x' })).http, 400)
  assertEquals((await api({ action: 'request_test', request_id: ID, zpl: '^XA^XZ' })).http, 201) // extra veld genegeerd
  const r2 = await api({ action: 'request_test', request_id: ID })
  assertEquals([r2.http, r2.body.nieuw, r2.body.status], [200, false, 'aangevraagd'])
  assertEquals((await api({ action: 'request_test', request_id: ID2 })).http, 409)
  assertEquals((await api({ action: 'test_status', request_id: ID2 })).body.status, 'onbekend')
  await server.shutdown()
} })

Deno.test({ name: 'geen aanvraag → printer krijgt niets', sanitizeOps: false, sanitizeResources: false, fn: async () => {
  const { server, base } = await opzet()
  const p = printer(base, { product: 'ZD411d', mac: '60:95:32:67:1e:a7' })
  await new Promise((r) => setTimeout(r, 4000))
  assertEquals(p.ontvangenZpl.length, 0)
  p.sluit(); await server.shutdown()
} })

Deno.test({ name: 'juiste printer, dubbele POST + 3 parallelle raw-kanalen + tweede hoofdkanaal → exact één etiket', sanitizeOps: false, sanitizeResources: false, fn: async () => {
  const { server, base, api } = await opzet()
  await Promise.all([api({ action: 'request_test', request_id: ID }), api({ action: 'request_test', request_id: ID })])
  const p = printer(base, { product: 'ZD411d', mac: '60:95:32:67:1e:a7' }, 3)
  const p2 = printer(base, { product: 'ZD411d', mac: '60:95:32:67:1e:a7' }, 3)
  await wachtOp(async () => (await api({ action: 'test_status', request_id: ID })).body.status === 'verzonden')
  await new Promise((r) => setTimeout(r, 7000)) // nog meer polls/reconnects
  assertEquals([...p.ontvangenZpl, ...p2.ontvangenZpl], [TEST_ZPL])
  const s = (await api({ action: 'test_status', request_id: ID })).body
  assertEquals([s.status, s.model_ok, s.mac_ok], ['verzonden', true, true])
  assertEquals((await api({ action: 'request_test', request_id: ID })).body.status, 'verzonden') // retry print niet opnieuw
  p.sluit(); p2.sluit(); await server.shutdown()
} })

for (const [naam, ident, reden] of [
  ['verkeerde MAC', { product: 'ZD411d', mac: '60:95:32:67:1E:A8' }, 'mac_wijkt_af'],
  ['verkeerd model', { product: 'ZD421-203dpi DT', mac: '60:95:32:67:1E:A7' }, 'model_wijkt_af'],
] as const) {
  Deno.test({ name: `geweigerd: ${naam}`, sanitizeOps: false, sanitizeResources: false, fn: async () => {
    const { server, base, api } = await opzet()
    await api({ action: 'request_test', request_id: ID })
    const p = printer(base, ident)
    await wachtOp(async () => (await api({ action: 'test_status', request_id: ID })).body.status === 'geweigerd_identiteit')
    assertEquals((await api({ action: 'test_status', request_id: ID })).body.reden, reden)
    assertEquals(p.ontvangenZpl.length, 0)
    p.sluit(); await server.shutdown()
  } })
}

Deno.test({ name: 'raw zonder token geweigerd', sanitizeOps: false, sanitizeResources: false, fn: async () => {
  const { server, base } = await opzet()
  const r = await fetch(base, { headers: { upgrade: 'websocket' } }); await r.body?.cancel()
  assertEquals(r.status, 401)
  await server.shutdown()
} })
