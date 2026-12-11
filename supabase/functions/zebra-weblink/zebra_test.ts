// Geïsoleerde simulatie: in-memory opslag + nagebootste printer. Raakt geen database of echte printer.
import { assert, assertEquals } from 'jsr:@std/assert@1'
import { ACTIEF, eersteKanaalpakket, isKaleZd411, isZd411d, type Opslag, RAW_PROTOCOL, type Rij, sgdUitBuffer, TEST_ZPL, VERWACHT_UNIEK_ID, ZEBRA_PROTOCOL } from './logica.ts'
import { maakHandler } from './index.ts'
import type { KeukenOpslag } from './productie.ts'
import { buildStickerZpl } from '../../../src/lib/labelZpl.ts'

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

async function opzet(keuken?: KeukenOpslag) {
  const opslag = Object.assign(geheugen(), { keuken })
  const server = Deno.serve({ hostname: '127.0.0.1', port: 0, onListen() {} }, maakHandler(() => opslag))
  const base = `http://127.0.0.1:${server.addr.port}/`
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

Deno.test({ name: 'Weblink zonder diagnose: gewone route staat standaard aan, respecteert uitschakeling en verifieert de raw-socket', sanitizeOps: false, sanitizeResources: false, fn: async () => {
  const zpl = buildStickerZpl({ type: 'vrij', naam: 'Soep', datum1: 'wo 09-12' })
  const vlag = 'ZEBRA_MIDSLAND_PRINT_ENABLED'
  const oud = Deno.env.get(vlag)
  try {
    for (const [instelling, aan] of [[undefined, true], ['false', false], ['true', true], ['onbekend', false]] as const) {
      if (instelling === undefined) Deno.env.delete(vlag)
      else Deno.env.set(vlag, instelling)
      let afgehaald = false
      let voltooid = false
      let hartslagen = 0
      const { server, base } = await opzet({
        async heeftWerk() { return !afgehaald },
        async hartslag() { hartslagen++ },
        async claim() {
          if (afgehaald) return null
          afgehaald = true
          return { id: 'm1', zpl }
        },
        async afronden(id, verzonden, ongeldig) {
          voltooid = id === 'm1' && verzonden && !ongeldig
          return true
        },
      })
      const p = printer(base, { product: 'ZD411', mac: MAC, uniek: VERWACHT_UNIEK_ID })
      try {
        if (aan) await wachtOp(async () => voltooid)
        else await new Promise((r) => setTimeout(r, 4000))
        assertEquals(afgehaald, aan)
        assertEquals(hartslagen, aan ? 1 : 0)
        assertEquals(p.ontvangenZpl, aan ? [zpl] : [])
      } finally { p.sluit(); await server.shutdown() }
    }
  } finally { if (oud === undefined) Deno.env.delete(vlag); else Deno.env.set(vlag, oud) }
} })

Deno.test({ name: 'expliciete diagnose krijgt een afzonderlijke beurt vóór een normale keukenopdracht', sanitizeOps: false, sanitizeResources: false, fn: async () => {
  const vlag = 'ZEBRA_MIDSLAND_PRINT_ENABLED'
  const oud = Deno.env.get(vlag)
  Deno.env.set(vlag, 'true')
  let productieAanroepen = 0
  const { server, base, api } = await opzet({
    async heeftWerk() { return true },
    async hartslag() { productieAanroepen++ },
    async claim() { productieAanroepen++; return null },
    async afronden() { productieAanroepen++; return false },
  })
  let p: ReturnType<typeof printer> | undefined
  try {
    await api({ action: 'request_test', request_id: ID })
    p = printer(base, { product: 'ZD411', mac: MAC, uniek: VERWACHT_UNIEK_ID })
    await wachtOp(async () => (await api({ action: 'test_status', request_id: ID })).body.status === 'verzonden')
    assertEquals(p.ontvangenZpl, [TEST_ZPL])
    assertEquals(productieAanroepen, 0)
  } finally {
    p?.sluit()
    await server.shutdown()
    if (oud === undefined) Deno.env.delete(vlag); else Deno.env.set(vlag, oud)
  }
} })

const fallbackGroet = (kanaal = '2', uniek = VERWACHT_UNIEK_ID) =>
  JSON.stringify({ unique_id: uniek, channel_name: RAW_PROTOCOL, channel_id: kanaal })
const discovery = JSON.stringify({ discovery_b64: 'AAAA' })

Deno.test('eerste pakket: ondubbelzinnige groet of discovery, complete binaire framing vereist', () => {
  const raw = fallbackGroet()
  for (let n = 0; n < raw.length; n++) assertEquals(eersteKanaalpakket(raw.slice(0,n)), 'wacht')
  for (const data of [raw, ' \n'+raw+'\r\n', raw+raw, raw+'"ongevraagd"']) assertEquals(eersteKanaalpakket(data), 'raw')
  for (const data of [raw+discovery, discovery+raw, fallbackGroet('0'), fallbackGroet('-1'), fallbackGroet('ABC'),
    fallbackGroet('2','anders'), raw.replace('v1.raw.', 'v1.config.'),
    raw.replace('"channel_id":','"channel_id":"3","channel_id":'),
    raw.replace('}',',"x":true}'), raw.replace('}',',"discovery_b64":"AAAA"}'),
    '{"discovery_b64":""}','{"channel_name":"v1.raw.zebra.com"}','[]','"waarde"']) {
    assertEquals(eersteKanaalpakket(data), 'ongeldig')
  }
  assertEquals(eersteKanaalpakket(discovery), 'hoofd')
})

async function simuleerFallback(
  base: string, protocol: string | undefined, fragmenten: (string | Uint8Array)[], geantwoord = VERWACHT_UNIEK_ID,
) {
  const ws = new WebSocket(base.replace('http','ws') + '?token=proeftoken-simulatie', protocol)
  ws.binaryType = 'arraybuffer'
  const vragen: string[] = [], labels: string[] = []
  ws.onopen = () => { for (const deel of fragmenten) ws.send(deel as string | Uint8Array<ArrayBuffer>) }
  ws.onmessage = e => {
    const s = dec.decode(e.data)
    if (s.startsWith('^XA')) { labels.push(s); return }
    vragen.push(s)
    const value = s.includes('device.product_name') ? 'ZD411d'
      : s.includes('internal_wired.mac_addr') ? MAC
      : s.includes('device.unique_id') ? geantwoord : null
    if (value !== null) ws.send(enc.encode(JSON.stringify(value)))
  }
  const gesloten = new Promise<void>(resolve => { ws.onclose = () => resolve() })
  return { ws, vragen, labels, gesloten }
}

Deno.test({name:'gewone keukenroute op herkend raw-kanaal zonder subprotocol blijft achter de productievlag',
  sanitizeOps:false, sanitizeResources:false, fn:async()=>{
    const vlag = 'ZEBRA_MIDSLAND_PRINT_ENABLED'
    const oud = Deno.env.get(vlag)
    const zpl = buildStickerZpl({ type: 'vrij', naam: 'Soep', datum1: 'wo 09-12' })
    try {
      for (const [instelling, aan] of [[undefined, true], ['false', false], ['true', true], ['onbekend', false]] as const) {
        if (instelling === undefined) Deno.env.delete(vlag)
        else Deno.env.set(vlag, instelling)
        let afgehaald = false
        let afgerond = false
        const {server,base} = await opzet({
          async heeftWerk() { return !afgehaald },
          async hartslag() {},
          async claim() { if (afgehaald) return null; afgehaald=true; return {id:'m1',zpl} },
          async afronden(id,verzonden,ongeldig) { afgerond=id==='m1'&&verzonden&&!ongeldig; return afgerond },
        })
        try {
          const r = await simuleerFallback(base, undefined, [enc.encode(fallbackGroet())])
          await r.gesloten
          assertEquals(afgehaald,aan)
          assertEquals(afgerond,aan)
          assertEquals(r.labels, aan ? [zpl] : [])
        } finally { await server.shutdown() }
      }
    } finally { if (oud===undefined) Deno.env.delete(vlag); else Deno.env.set(vlag,oud) }
}})

for (const protocol of [undefined, ZEBRA_PROTOCOL]) {
  Deno.test({name:'raw-groet via '+(protocol ?? 'ontbrekend subprotocol')+' en dubbele verbinding verstuurt exact eenmaal', sanitizeOps:false, sanitizeResources:false, fn:async()=>{
    const { server, base, api, opslag } = await opzet()
    await api({ action: 'request_test', request_id: ID })
    await opslag.zet(ID,['aangevraagd'],'kanaal_aangevraagd')
    const g=fallbackGroet()
    const stukken = [enc.encode(g.slice(0,7)), enc.encode(g.slice(7,38)), enc.encode(g.slice(38) + '"ongevraagd"')]
    const [a,b]=await Promise.all([simuleerFallback(base,protocol,stukken),simuleerFallback(base,protocol,stukken)])
    try {
      await wachtOp(async()=>a.labels.length+b.labels.length===1)
      assertEquals([...a.labels,...b.labels], [TEST_ZPL])
      assertEquals([...a.vragen,...b.vragen].filter(s=>s.includes('device.unique_id')).length,1)
      assertEquals((await api({action:'test_status',request_id:ID})).body.status,'verzonden')
      const c=await simuleerFallback(base,protocol,[enc.encode(g)])
      await c.gesloten
      assertEquals(c.labels.length,0)
    } finally { a.ws.close(); b.ws.close(); await server.shutdown() }
  }})
}

Deno.test({name:'foute, onvolledige of tekstuele raw-identiteit verbruikt geen aanvraag; SGD-ID blijft verplicht',sanitizeOps:false,sanitizeResources:false,fn:async()=>{
  const {server,base,api,opslag}=await opzet()
  await api({action:'request_test',request_id:ID})
  await opslag.zet(ID,['aangevraagd'],'kanaal_aangevraagd')
  try {
    for(const frame of [fallbackGroet(),enc.encode(fallbackGroet('2','anders')),enc.encode(fallbackGroet('ongeldig')),
      enc.encode(fallbackGroet().replace(RAW_PROTOCOL,'v1.config.zebra.com'))]){
      const r=await simuleerFallback(base,undefined,[frame])
      await r.gesloten
      assertEquals(r.vragen.length+r.labels.length,0)
    }
    assertEquals((await api({action:'test_status',request_id:ID})).body.status,'kanaal_aangevraagd')
    const r=await simuleerFallback(base,ZEBRA_PROTOCOL,[enc.encode(fallbackGroet())],'ander apparaat')
    await r.gesloten
    assertEquals(r.labels.length,0)
    assertEquals((await api({action:'test_status',request_id:ID})).body.reden,'uniek_id_wijkt_af')
  }finally{await server.shutdown()}
}})
