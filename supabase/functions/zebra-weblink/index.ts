// Proef: laat de Zebra ZD411d in Midsland zelf verbinding maken via Link-OS Weblink.
// Alleen verbinding + logging van gebeurtenistype en timing; verstuurt GEEN labels,
// schrijft niets in de database en logt nooit token, URL of discovery-inhoud.
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors'

export const ZEBRA_PROTOCOL = 'v1.weblink.zebra.com'

function gelijk(a: string, b: string): boolean {
  if (a.length !== b.length) return false
  let d = 0
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return d === 0
}

/** Herkent het Zebra-discoverybericht (binair JSON met discovery_b64) zonder inhoud terug te geven. */
export function isDiscovery(data: unknown): boolean {
  if (typeof data === 'string') return false
  try {
    const bytes = data instanceof ArrayBuffer ? new Uint8Array(data) : new Uint8Array(data as ArrayBufferLike)
    const json = JSON.parse(new TextDecoder().decode(bytes))
    return typeof json?.discovery_b64 === 'string' && json.discovery_b64.length > 0
  } catch {
    return false
  }
}

function log(gebeurtenis: string, extra: Record<string, unknown> = {}) {
  console.log(JSON.stringify({ zebra: gebeurtenis, ...extra }))
}

export function handler(req: Request): Response {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  const verwacht = Deno.env.get('ZEBRA_WEBLINK_TOKEN') ?? ''
  const gegeven = new URL(req.url).searchParams.get('token') ?? ''
  if (!verwacht || !gelijk(verwacht, gegeven)) {
    log('geweigerd_token')
    return new Response('unauthorized', { status: 401, headers: corsHeaders })
  }
  if ((req.headers.get('upgrade') ?? '').toLowerCase() !== 'websocket') {
    log('http_zonder_upgrade')
    return new Response(JSON.stringify({ ok: true, info: 'wacht op printerverbinding' }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
  const gevraagd = (req.headers.get('sec-websocket-protocol') ?? '').split(',').map((p) => p.trim())
  const zebra = gevraagd.includes(ZEBRA_PROTOCOL)
  const { socket, response } = Deno.upgradeWebSocket(req, zebra ? { protocol: ZEBRA_PROTOCOL } : {})
  // Zebra vraagt Content-Length: 0 op de 101; zet het waar de runtime dat toelaat.
  try { response.headers.set('Content-Length', '0') } catch { /* headers onveranderlijk */ }
  const start = Date.now()
  const sec = () => Math.round((Date.now() - start) / 1000)
  let discovery = false
  let berichten = 0
  socket.binaryType = 'arraybuffer'
  socket.onopen = () => log('socket_open', { zebra_protocol: zebra })
  socket.onmessage = (e) => {
    berichten++
    if (!discovery && isDiscovery(e.data)) {
      discovery = true
      log('printer_handshake_discovery', { na_ms: Date.now() - start })
    } else {
      log('bericht', { soort: typeof e.data === 'string' ? 'tekst' : 'binair', nr: berichten })
    }
  }
  socket.onclose = (e) => log('verbroken', { code: e.code, seconden: sec(), discovery, berichten })
  socket.onerror = () => log('fout', { seconden: sec() })
  return response
}

if (import.meta.main) Deno.serve(handler)
