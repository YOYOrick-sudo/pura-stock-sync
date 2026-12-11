// Zebra ZD411d Midsland via Link-OS Weblink.
// Het hoofdkanaal opent raw voor de vaste diagnose en, na inschakeling, keukenetiketten.
// Gewone opdrachten worden op het raw-kanaal gebonden aan model, bedraad MAC en apparaat-ID.
// Beheer-API (POST, header x-zebra-token): request_test / test_status. Logt nooit token, MAC of serienummer.
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors'
import { z } from 'npm:zod@3'
import {
  claimKanaal, eersteKanaalpakket, gelijk, heeftGroet, type Opslag, RAW_PROTOCOL, sgdUitBuffer, testStatus, UUID, vraagTestAan, verwerkRaw,
  ZEBRA_PROTOCOL,
} from './logica.ts'
import { supabaseOpslag } from './opslag.ts'
import { type KeukenOpslag, verwerkKeukenKanaal } from './productie.ts'

const POLL_MS = 3000
const SGD_TIMEOUT_MS = 8000
const RAW_HERHAAL_MS = 15_000
const HARTSLAG_MS = 60_000
const enc = new TextEncoder()
const dec = new TextDecoder()

function log(gebeurtenis: string, extra: Record<string, unknown> = {}) {
  console.log(JSON.stringify({ zebra: gebeurtenis, ...extra }))
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })

const Body = z.object({ action: z.enum(['request_test', 'test_status']), request_id: z.string().regex(UUID) })

async function beheer(req: Request, opslag: Opslag, token: string): Promise<Response> {
  if (!gelijk(token, req.headers.get('x-zebra-token') ?? '')) {
    log('beheer_geweigerd')
    return json({ fout: 'unauthorized' }, 401)
  }
  let raw: unknown
  try { raw = await req.json() } catch { return json({ fout: 'ongeldige_json' }, 400) }
  const p = Body.safeParse(raw)
  if (!p.success) return json({ fout: p.error.flatten().fieldErrors }, 400)
  try {
    const r = p.data.action === 'request_test'
      ? await vraagTestAan(opslag, p.data.request_id)
      : await testStatus(opslag, p.data.request_id)
    log('beheer', { actie: p.data.action, http: r.http, status: (r.body as { status?: string }).status })
    return json(r.body, r.http)
  } catch {
    log('beheer_fout')
    return json({ fout: 'opslag_fout' }, 500)
  }
}

// De gateway kan een raw-verbinding zonder herkenbaar subprotocol doorgeven.
function kiesKanaal(socket: WebSocket, opslag: Opslag, keuken?: KeukenOpslag) {
  const decoder = new TextDecoder('utf-8', { fatal: true })
  let buffer = ''
  let bytes = 0
  let timer: ReturnType<typeof setTimeout>
  const start = Date.now()
  const weiger = () => {
    clearTimeout(timer)
    socket.onmessage = null
    log('kanaalgroet_geweigerd')
    try { socket.close(1008) } catch { /* al gesloten */ }
  }
  socket.onopen = () => {
    log('socket_open', { kanaal: 'onbepaald' })
    timer = setTimeout(weiger, 15_000)
  }
  socket.onclose = () => { clearTimeout(timer) }
  socket.onerror = () => log('fout', { kanaal: 'onbepaald' })
  socket.onmessage = (e) => {
    if (!(e.data instanceof ArrayBuffer) || (bytes += e.data.byteLength) > 65_536) return weiger()
    try { buffer += decoder.decode(e.data, { stream: true }) } catch { return weiger() }
    const rol = eersteKanaalpakket(buffer)
    if (rol === 'wacht') return
    if (rol === 'ongeldig') return weiger()
    clearTimeout(timer)
    socket.onmessage = null
    log('kanaal_herkend', { kanaal: rol })
    if (rol === 'raw') rawKanaal(socket, opslag, keuken, true)
    else hoofdkanaal(socket, opslag, start, keuken)
  }
}

function hoofdkanaal(socket: WebSocket, opslag: Opslag, start: number, keuken?: KeukenOpslag) {
  let bezig = false
  let laatsteRawVerzoek = 0
  log('printer_handshake_discovery', { na_ms: Date.now() - start })
  const timer = setInterval(async () => {
    if (bezig || socket.readyState !== WebSocket.OPEN) return
    bezig = true
    try {
      const id = await claimKanaal(opslag)
      const sindsVerzoek = Date.now() - laatsteRawVerzoek
      // Elk raw-kanaal sluit na zijn batch. Ook in rust controleren we eens per
      // minuut de echte identiteit, zodat de statusbalk een geldige hartslag krijgt.
      const voorKeuken = !id && keuken && sindsVerzoek >= RAW_HERHAAL_MS
        && (sindsVerzoek >= HARTSLAG_MS || await keuken.heeftWerk())
      if ((id || voorKeuken) && socket.readyState === WebSocket.OPEN) {
        socket.send(enc.encode(JSON.stringify({ open: RAW_PROTOCOL })))
        laatsteRawVerzoek = Date.now()
        log('raw_kanaal_aangevraagd')
      }
    } catch { log('poll_fout') } finally { bezig = false }
  }, POLL_MS)
  socket.onclose = (e) => { clearInterval(timer); log('verbroken', { kanaal: 'hoofd', code: e.code, seconden: Math.round((Date.now() - start) / 1000), discovery: true }) }
  socket.onerror = () => log('fout', { kanaal: 'hoofd' })
}

function rawKanaal(socket: WebSocket, opslag: Opslag, keuken?: KeukenOpslag, viaGroet = false) {
  let buffer = ''
  let gestart = false
  let wacht: (() => void) | null = null
  let annuleer: (() => void) | null = null
  const isOpen = () => socket.readyState === WebSocket.OPEN
  const vraag = (cmd: string) => new Promise<string | null>((resolve) => {
    // Alleen een nog onvolledige raw-groet blijft staan; die wordt bij aankomst overgeslagen.
    if (!isOpen()) { resolve(null); return }
    const vooraf = sgdUitBuffer(buffer)
    buffer = vooraf.soort === 'wacht' && vooraf.rest.startsWith('{') ? vooraf.rest : ''
    const klaar = (waarde: string | null) => {
      clearTimeout(t)
      annuleer = null
      wacht = null
      resolve(waarde)
    }
    const t = setTimeout(() => klaar(null), SGD_TIMEOUT_MS)
    annuleer = () => klaar(null)
    wacht = () => {
      const r = sgdUitBuffer(buffer)
      if (r.soort !== 'wacht') klaar(r.soort === 'waarde' ? r.waarde : null)
    }
    try { socket.send(enc.encode(cmd)) } catch { klaar(null) }
  })
  const start = async () => {
    if (gestart) return
    gestart = true
    try {
      const kanaal = {
        vraag,
        stuur: (data: string) => {
          if (!isOpen()) throw new Error('raw_gesloten')
          socket.send(enc.encode(data))
        },
      }
      const uitkomst = await verwerkRaw(opslag, kanaal, Date.now(), viaGroet)
      if (uitkomst === null && keuken && isOpen()) {
        await verwerkKeukenKanaal(keuken, kanaal, isOpen)
      }
      log('raw_uitkomst', { status: uitkomst ?? 'geen_diagnose' })
    } catch { log('raw_fout') }
    setTimeout(() => { try { socket.close(1000) } catch { /* al dicht */ } }, 2000)
  }
  socket.onopen = () => { log('socket_open', { kanaal: 'raw' }); setTimeout(start, 3000) }
  socket.onmessage = (e) => {
    buffer += typeof e.data === 'string' ? e.data : dec.decode(new Uint8Array(e.data as ArrayBuffer))
    if (!gestart) { if (heeftGroet(buffer)) start(); return }
    wacht?.()
  }
  socket.onclose = (e) => {
    annuleer?.()
    log('verbroken', { kanaal: 'raw', code: e.code })
  }
  socket.onerror = () => log('fout', { kanaal: 'raw' })
  if (viaGroet) void start() // De socket is al open en de eerste binair ontvangen groet is gevalideerd.
}

export function maakHandler(opslagFn: () => Opslag & { keuken?: KeukenOpslag }) {
  return async (req: Request): Promise<Response> => {
    if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
    const token = Deno.env.get('ZEBRA_WEBLINK_TOKEN') ?? ''
    if (!token) return json({ fout: 'niet_geconfigureerd' }, 503)
    if (req.method === 'POST' && req.headers.has('x-zebra-token')) return beheer(req, opslagFn(), token)
    if (!gelijk(token, new URL(req.url).searchParams.get('token') ?? '')) {
      log('geweigerd_token')
      return new Response('unauthorized', { status: 401, headers: corsHeaders })
    }
    if ((req.headers.get('upgrade') ?? '').toLowerCase() !== 'websocket') {
      log('http_zonder_upgrade')
      return json({ ok: true, info: 'wacht op printerverbinding' })
    }
    const gevraagd = (req.headers.get('sec-websocket-protocol') ?? '').split(',').map((p) => p.trim())
    const isRaw = gevraagd.includes(RAW_PROTOCOL)
    const protocol = isRaw ? RAW_PROTOCOL : gevraagd.includes(ZEBRA_PROTOCOL) ? ZEBRA_PROTOCOL : undefined
    const { socket, response } = Deno.upgradeWebSocket(req, protocol ? { protocol } : {})
    try { response.headers.set('Content-Length', '0') } catch { /* onveranderlijk */ }
    socket.binaryType = 'arraybuffer'
    const opslag = opslagFn()
    const keukenActief = (Deno.env.get('ZEBRA_MIDSLAND_PRINT_ENABLED') ?? 'true') === 'true'
    const keuken = keukenActief ? opslag.keuken : undefined
    if (isRaw) rawKanaal(socket, opslag, keuken)
    else kiesKanaal(socket, opslag, keuken)
    return response
  }
}

export const handler = maakHandler(supabaseOpslag)

if (import.meta.main) Deno.serve(handler)
