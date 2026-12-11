// Zebra ZD411d Midsland via Link-OS Weblink.
// Hoofdkanaal (v1.weblink.zebra.com): aanmelding + alleen op expliciete aanvraag één raw-kanaal openen.
// Raw-kanaal (v1.raw.zebra.com): model en bedraad MAC via SGD verifiëren, dan maximaal één vast testetiket.
// Beheer-API (POST, header x-zebra-token): request_test / test_status. Logt nooit token, MAC of serienummer.
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors'
import { z } from 'npm:zod@3'
import {
  claimKanaal, eersteKanaalpakket, gelijk, heeftGroet, type Opslag, RAW_PROTOCOL, sgdUitBuffer, testStatus, UUID, vraagTestAan, verwerkRaw,
  ZEBRA_PROTOCOL,
} from './logica.ts'
import { supabaseOpslag } from './opslag.ts'

const POLL_MS = 3000
const SGD_TIMEOUT_MS = 8000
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
function kiesKanaal(socket: WebSocket, opslag: Opslag) {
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
    if (rol === 'raw') rawKanaal(socket, opslag, true)
    else hoofdkanaal(socket, opslag, start)
  }
}

function hoofdkanaal(socket: WebSocket, opslag: Opslag, start: number) {
  let bezig = false
  log('printer_handshake_discovery', { na_ms: Date.now() - start })
  const timer = setInterval(async () => {
    if (bezig || socket.readyState !== WebSocket.OPEN) return
    bezig = true
    try {
      const id = await claimKanaal(opslag)
      if (id && socket.readyState === WebSocket.OPEN) {
        socket.send(enc.encode(JSON.stringify({ open: RAW_PROTOCOL })))
        log('raw_kanaal_aangevraagd')
      }
    } catch { log('poll_fout') } finally { bezig = false }
  }, POLL_MS)
  socket.onclose = (e) => { clearInterval(timer); log('verbroken', { kanaal: 'hoofd', code: e.code, seconden: Math.round((Date.now() - start) / 1000), discovery: true }) }
  socket.onerror = () => log('fout', { kanaal: 'hoofd' })
}

function rawKanaal(socket: WebSocket, opslag: Opslag, viaGroet = false) {
  let buffer = ''
  let gestart = false
  let wacht: (() => void) | null = null
  const vraag = (cmd: string) => new Promise<string | null>((resolve) => {
    // Alleen een nog onvolledige raw-groet blijft staan; die wordt bij aankomst overgeslagen.
    const vooraf = sgdUitBuffer(buffer)
    buffer = vooraf.soort === 'wacht' && vooraf.rest.startsWith('{') ? vooraf.rest : ''
    const t = setTimeout(() => { wacht = null; resolve(null) }, SGD_TIMEOUT_MS)
    wacht = () => {
      const r = sgdUitBuffer(buffer)
      if (r.soort === 'wacht') return
      clearTimeout(t); wacht = null
      resolve(r.soort === 'waarde' ? r.waarde : null)
    }
    socket.send(enc.encode(cmd))
  })
  const start = async () => {
    if (gestart) return
    gestart = true
    try {
      const uitkomst = await verwerkRaw(opslag, {
        vraag,
        stuur: (data) => {
          if (socket.readyState !== WebSocket.OPEN) throw new Error('raw_gesloten')
          socket.send(enc.encode(data))
        },
      }, Date.now(), viaGroet)
      log('raw_uitkomst', { status: uitkomst ?? 'geen_aanvraag' })
    } catch { log('raw_fout') }
    setTimeout(() => { try { socket.close(1000) } catch { /* al dicht */ } }, 2000)
  }
  socket.onopen = () => { log('socket_open', { kanaal: 'raw' }); setTimeout(start, 3000) }
  socket.onmessage = (e) => {
    buffer += typeof e.data === 'string' ? e.data : dec.decode(new Uint8Array(e.data as ArrayBuffer))
    if (!gestart) { if (heeftGroet(buffer)) start(); return }
    wacht?.()
  }
  socket.onclose = (e) => log('verbroken', { kanaal: 'raw', code: e.code })
  socket.onerror = () => log('fout', { kanaal: 'raw' })
  if (viaGroet) void start() // De socket was al open toen de groet de rol bepaalde.
}

export function maakHandler(opslagFn: () => Opslag) {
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
    if (isRaw) rawKanaal(socket, opslagFn())
    else kiesKanaal(socket, opslagFn())
    return response
  }
}

export const handler = maakHandler(supabaseOpslag)

if (import.meta.main) Deno.serve(handler)
