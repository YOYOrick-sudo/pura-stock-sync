// Proef (stap 2a): laat de Zebra ZD411d in Midsland zelf verbinding maken via Link-OS weblink.
// Alleen verbinding + logging; verstuurt GEEN labels en schrijft niets in de database.
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors'

function gelijk(a: string, b: string): boolean {
  if (a.length !== b.length) return false
  let d = 0
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return d === 0
}

Deno.serve((req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  const verwacht = Deno.env.get('ZEBRA_WEBLINK_TOKEN') ?? ''
  const gegeven = new URL(req.url).searchParams.get('token') ?? ''
  if (!verwacht || !gelijk(verwacht, gegeven)) {
    return new Response('unauthorized', { status: 401, headers: corsHeaders })
  }
  if ((req.headers.get('upgrade') ?? '').toLowerCase() !== 'websocket') {
    return new Response(JSON.stringify({ ok: true, info: 'wacht op printerverbinding' }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
  const protocol = req.headers.get('sec-websocket-protocol')?.split(',')[0]?.trim()
  const { socket, response } = Deno.upgradeWebSocket(req, protocol ? { protocol } : {})
  const start = Date.now()
  socket.onopen = () => console.log('[zebra] verbonden', { protocol })
  socket.onmessage = (e) => {
    const t = typeof e.data === 'string' ? e.data : '[binair]'
    console.log('[zebra] bericht', t.slice(0, 300))
  }
  socket.onclose = (e) => console.log('[zebra] verbroken', { code: e.code, seconden: Math.round((Date.now() - start) / 1000) })
  socket.onerror = () => console.log('[zebra] fout')
  return response
})
