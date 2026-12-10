// Geïsoleerde simulatie: in-memory opslag + nagebootste printer. Raakt geen database of echte printer.
import { assert, assertEquals } from 'jsr:@std/assert@1'
import { ACTIEF, isKaleZd411, isZd411d, type Opslag, RAW_PROTOCOL, type Rij, sgdUitBuffer, TEST_ZPL, VERWACHT_UNIEK_ID, ZEBRA_PROTOCOL } from './logica.ts'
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
type Groet = 'direct' | 'laat' | 'gefragmenteerd_laat' | 'geen'
interface Ident { product: string; mac: string | null; uniek?: string | null; groet?: Groet }
const groetJson = (i: number) => JSON.stringify({ unique_id: 'GROET-ID', channel_name: RAW_PROTOCOL, channel_id: String(i + 2) })

function printer(base: string, ident: Ident, rawPerOpen = 1) {
  const ws = base.replace('http', 'ws') + '?token=proeftoken-simulatie'
  const ontvangenZpl: string[] = []
  const sockets: WebSocket[] = []
  const hoofd = new WebSocket(ws, ZEBRA_PROTOCOL); hoofd.binaryType = 'arraybuffer'; sockets.push(hoofd)
  hoofd.onopen = () => hoofd.send(enc.encode(JSON.stringify({ discovery_b64: 'AAAA' })))
  hoofd.onmessage = (e) => {
    if (JSON.parse(dec.decode(e.data)).open !== RAW_PROTOCOL) return
    for (let i = 0; i < rawPerOpen; i++) {
      const raw = new WebSocket(ws, RAW_PROTOCOL); raw.binaryType = 'arraybuffer'; sockets.push(raw)
      const groet = ident.groet ?? 'direct'
      raw.onopen = () => { if (groet === 'direct') raw.send(enc.encode(groetJson(i))) }
      const antwoord = (v: string | null | undefined) => { if (v != null) raw.send(enc.encode(`"${v}"`)) }
      raw.onmessage = (m) => {
        const t = dec.decode(m.data)
        if (t.includes('device.product_name')) {
          // Te late groet: pas na de fallback-start, vlak vóór het SGD-antwoord.
          if (groet === 'laat') raw.send(enc.encode(groetJson(i)))
          if (groet === 'gefragmenteerd_laat') { const g = groetJson(i); raw.send(enc.encode(g.slice(0, 9))); raw.send(enc.encode(g.slice(9, 30))); raw.send(enc.encode(g.slice(30))) }
          antwoord(ident.product)
        } else if (t.includes('internal_wired.mac_addr')) antwoord(ident.mac)
        else if (t.includes('device.unique_id')) antwoord(ident.uniek)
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
  assert(isKaleZd411('ZD411')); assert(isKaleZd411(' zd411 ')); assert(!isKaleZd411('ZD411t')); assert(!isKaleZd411('ZD4110')); assert(!isKaleZd411('ZD411*'))
  assert(!isZd411d('ZD411'))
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

Deno.test('SGD-parser: raw-groet nooit als waarde, fail-closed', () => {
  const g = JSON.stringify({ unique_id: 'A', channel_name: RAW_PROTOCOL, channel_id: '2' })
  assertEquals(sgdUitBuffer(g).soort, 'wacht')
  assertEquals(sgdUitBuffer(g.slice(0, 12)).soort, 'wacht')
  assertEquals(sgdUitBuffer(g + '"ZD411"'), { soort: 'waarde', waarde: 'ZD411' })
  assertEquals(sgdUitBuffer(g + g + ' "x" '), { soort: 'waarde', waarde: 'x' })
  assertEquals(sgdUitBuffer('"ZD4'), { soort: 'wacht', rest: '"ZD4' })
  assertEquals(sgdUitBuffer('{"ander":"x"}"ZD411"').soort, 'ongeldig')
  assertEquals(sgdUitBuffer('rommel').soort, 'ongeldig')
  assertEquals(sgdUitBuffer('"a""b"').soort, 'ongeldig')
})

const MAC = '60:95:32:67:1e:a7'
for (const [naam, ident] of [
  ['kale ZD411 + MAC + uniek ID, directe groet', { product: 'ZD411', mac: MAC, uniek: VERWACHT_UNIEK_ID }],
  ['kale zd411 (case/trim), te late groet', { product: ' zd411 ', mac: MAC, uniek: VERWACHT_UNIEK_ID, groet: 'laat' }],
  ['kale ZD411, gefragmenteerde te late groet', { product: 'ZD411', mac: MAC, uniek: VERWACHT_UNIEK_ID, groet: 'gefragmenteerd_laat' }],
  ['ZD411d zonder groet (fallback) blijft werken', { product: 'ZD411d', mac: MAC, groet: 'geen' }],
] as const) {
  Deno.test({ name: `verzonden: ${naam}`, sanitizeOps: false, sanitizeResources: false, fn: async () => {
    const { server, base, api } = await opzet()
    await api({ action: 'request_test', request_id: ID })
    const p = printer(base, ident as Ident, 2)
    await wachtOp(async () => (await api({ action: 'test_status', request_id: ID })).body.status === 'verzonden')
    const s = (await api({ action: 'test_status', request_id: ID })).body
    assert(!JSON.stringify(s).includes(VERWACHT_UNIEK_ID) && !JSON.stringify(s).includes('GROET-ID'))
    assertEquals(p.ontvangenZpl, [TEST_ZPL])
    p.sluit(); await server.shutdown()
  } })
}

for (const [naam, ident, status, reden] of [
  ['kale ZD411, uniek ID wijkt af', { product: 'ZD411', mac: MAC, uniek: 'ANDERS000000' }, 'geweigerd_identiteit', 'uniek_id_wijkt_af'],
  ['kale ZD411, uniek ID ontbreekt (timeout)', { product: 'ZD411', mac: MAC, uniek: null }, 'fout_verificatie', 'geen_sgd_antwoord'],
  ['kale ZD411, verkeerde MAC', { product: 'ZD411', mac: '60:95:32:67:1E:A8', uniek: VERWACHT_UNIEK_ID }, 'geweigerd_identiteit', 'mac_wijkt_af'],
  ['kale ZD411, MAC ontbreekt (timeout)', { product: 'ZD411', mac: null, uniek: VERWACHT_UNIEK_ID }, 'fout_verificatie', 'geen_sgd_antwoord'],
  ['model ontbreekt (timeout)', { product: null as unknown as string, mac: MAC }, 'fout_verificatie', 'geen_sgd_antwoord'],
  ['ZD411 met achtervoegsel geen wildcard', { product: 'ZD411x', mac: MAC, uniek: VERWACHT_UNIEK_ID }, 'geweigerd_identiteit', 'model_wijkt_af'],
] as const) {
  Deno.test({ name: `geen verzending: ${naam}`, sanitizeOps: false, sanitizeResources: false, fn: async () => {
    const { server, base, api } = await opzet()
    await api({ action: 'request_test', request_id: ID })
    const p = printer(base, ident as Ident)
    await wachtOp(async () => (await api({ action: 'test_status', request_id: ID })).body.status === status, 30000)
    const s = (await api({ action: 'test_status', request_id: ID })).body
    assertEquals(s.reden, reden)
    assert(!JSON.stringify(s).includes(VERWACHT_UNIEK_ID))
    assertEquals(p.ontvangenZpl.length, 0)
    p.sluit(); await server.shutdown()
  } })
}
