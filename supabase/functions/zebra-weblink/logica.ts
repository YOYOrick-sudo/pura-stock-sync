// Pure logica + statusmachine voor het ene Midsland-diagnosetestetiket.
// Geen labelinhoud van buitenaf: de ZPL hieronder is vast.

export const ZEBRA_PROTOCOL = 'v1.weblink.zebra.com'
export const RAW_PROTOCOL = 'v1.raw.zebra.com'
export const VERWACHT_MAC = '60:95:32:67:1E:A7'
/** Alleen voor het kale model ZD411: extra vaste apparaatidentiteit. Nooit loggen, opslaan of teruggeven. */
export const VERWACHT_UNIEK_ID = 'DFJ255203043'
export const VERVAL_MS = 10 * 60 * 1000

export const TEST_ZPL =
  '^XA^CI28^PW406^LL203^FO20,60^A0N,34,34^FDPURA VIDA MIDSLAND – TEST^FS^PQ1^XZ'

export type Status =
  | 'aangevraagd' | 'kanaal_aangevraagd' | 'verificatie' | 'verzenden'
  | 'verzonden' | 'onzeker' | 'geweigerd_identiteit' | 'fout_verificatie' | 'verlopen'

export const ACTIEF: Status[] = ['aangevraagd', 'kanaal_aangevraagd', 'verificatie', 'verzenden']

export interface Rij {
  request_id: string
  status: Status
  aangevraagd_op: string
  verloopt_op: string
  bijgewerkt_op: string
  model: string | null
  model_ok: boolean | null
  mac_ok: boolean | null
  reden: string | null
}

export interface Opslag {
  haal(id: string): Promise<Rij | null>
  /** 'ok' | 'bestaat' (zelfde id) | 'bezet' (andere actieve test) */
  voegToe(id: string, verlooptOp: string): Promise<'ok' | 'bestaat' | 'bezet'>
  /** Atomische overgang; true alleen voor precies één aanroeper. */
  zet(id: string, van: Status[], naar: Status, extra?: Partial<Rij>): Promise<boolean>
  eersteMetStatus(status: Status, nuIso: string): Promise<string | null>
  /** Verlopen actieve rijen afsluiten: vóór verzenden → verlopen, tijdens verzenden → onzeker. */
  ruimOp(nuIso: string): Promise<void>
}

export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

export function gelijk(a: string, b: string): boolean {
  if (!a || a.length !== b.length) return false
  let d = 0
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return d === 0
}

/** Eerste "waarde" uit een SGD-antwoord, of null zolang het nog niet compleet/geldig is. */
export function sgdWaarde(buffer: string): string | null {
  const r = sgdUitBuffer(buffer)
  return r.soort === 'waarde' ? r.waarde : null
}

export type SgdLees =
  | { soort: 'waarde'; waarde: string }
  | { soort: 'wacht'; rest: string }
  | { soort: 'ongeldig' }

/** Lengte van een compleet JSON-object aan het begin van s, of -1 zolang het onvolledig is. */
function jsonEinde(s: string): number {
  let diepte = 0, inStr = false, esc = false
  for (let i = 0; i < s.length; i++) {
    const c = s[i]
    if (inStr) { if (esc) esc = false; else if (c === '\\') esc = true; else if (c === '"') inStr = false; continue }
    if (c === '"') inStr = true
    else if (c === '{') diepte++
    else if (c === '}' && --diepte === 0) return i + 1
  }
  return -1
}

/** Classificeer uitsluitend het eerste binaire bericht. Ongevraagde SGD-tekst levert geen identiteit op. */
export function eersteKanaalpakket(buffer: string): 'wacht' | 'ongeldig' | 'hoofd' | 'raw' {
  let s = buffer.trimStart()
  let kanaal: 'hoofd' | 'raw' | undefined
  while (s.startsWith('{')) {
    const einde = jsonEinde(s)
    if (einde < 0) return 'wacht'
    const header = s.slice(0, einde)
    let obj
    try { obj = JSON.parse(header) } catch { return 'ongeldig' }
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return 'ongeldig'
    let rol: 'hoofd' | 'raw'
    if (typeof obj.discovery_b64 === 'string' && obj.discovery_b64.length > 0) {
      if ('channel_name' in obj || 'channel_id' in obj) return 'ongeldig'
      rol = 'hoofd'
    } else {
      // De officiële groet heeft drie letterlijke sleutels en een decimaal kanaalnummer.
      // Tel ook de sleutelposities in de JSON om dubbel geleverde sleutels te weigeren.
      const keys = Object.keys(obj)
      if (keys.length !== 3 || (header.match(/"(?:[^"\\]|\\.)*"\s*:/g) ?? []).length !== 3
        || !keys.every(k => GROET_SLEUTELS.includes(k)) || obj.channel_name !== RAW_PROTOCOL
        || typeof obj.unique_id !== 'string' || !gelijk(obj.unique_id, VERWACHT_UNIEK_ID)
        || typeof obj.channel_id !== 'string' || !/^[1-9]\d{0,8}$/.test(obj.channel_id)) return 'ongeldig'
      rol = 'raw'
    }
    if (kanaal && kanaal !== rol) return 'ongeldig'
    kanaal = rol
    s = s.slice(einde).trimStart()
  }
  if (!kanaal) return s ? 'ongeldig' : 'wacht'
  // Eventueel meegeleverd SGD-antwoord hoort niet bij een vraag van deze sessie. Weggooien.
  if (s && !(kanaal === 'raw' && /^"[^"\r\n]*"\s*$/.test(s))) return 'ongeldig'
  return kanaal
}

const GROET_SLEUTELS = ['unique_id', 'channel_name', 'channel_id']

/**
 * Leest één SGD-antwoord ("waarde") uit de buffer. Officiële raw-groeten (JSON met
 * unique_id/channel_name/channel_id), ook te laat of gefragmenteerd, worden overgeslagen
 * en nooit als waarde gezien. Elke andere inhoud is ongeldig (fail-closed).
 */
export function sgdUitBuffer(buffer: string): SgdLees {
  let s = buffer.replace(/^\s+/, '')
  while (s.startsWith('{')) {
    const eind = jsonEinde(s)
    if (eind < 0) return { soort: 'wacht', rest: s }
    let obj: unknown
    try { obj = JSON.parse(s.slice(0, eind)) } catch { return { soort: 'ongeldig' } }
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return { soort: 'ongeldig' }
    const keys = Object.keys(obj)
    if (!keys.length || !keys.every((k) => GROET_SLEUTELS.includes(k))) return { soort: 'ongeldig' }
    s = s.slice(eind).replace(/^\s+/, '')
  }
  if (s === '') return { soort: 'wacht', rest: '' }
  if (!s.startsWith('"')) return { soort: 'ongeldig' }
  const m = s.match(/^"([^"]*)"\s*$/)
  if (m) return { soort: 'waarde', waarde: m[1].trim() }
  if (s.indexOf('"', 1) < 0) return { soort: 'wacht', rest: s }
  return { soort: 'ongeldig' }
}

/** True zodra de buffer een complete, geldige raw-groet bevat. */
export function heeftGroet(buffer: string): boolean {
  const s = buffer.replace(/^\s+/, '')
  if (!s.startsWith('{')) return false
  const r = sgdUitBuffer(s)
  return r.soort !== 'ongeldig' && !(r.soort === 'wacht' && r.rest.startsWith('{'))
}

/** ZD411d (direct thermal). Zebra meldt dit als bv. "ZD411d" of "ZD411-203dpi DT". */
export function isZd411d(productName: string): boolean {
  const p = productName.trim().toUpperCase()
  return /^ZD411D(\b|-|\s|$)/.test(p) || /^ZD411-\d{3}DPI\s+DT\b/.test(p)
}

/** Kaal model "ZD411" (exact, na trim, hoofdletterongevoelig); vraagt extra uniek-ID-controle. */
export function isKaleZd411(productName: string): boolean {
  return productName.trim().toUpperCase() === 'ZD411'
}

export function normMac(mac: string): string {
  return mac.trim().toUpperCase().replace(/-/g, ':')
}

export function publiekeStatus(r: Rij | null) {
  if (!r) return { status: 'onbekend' as const }
  return {
    status: r.status,
    aangevraagd_op: r.aangevraagd_op,
    verloopt_op: r.verloopt_op,
    bijgewerkt_op: r.bijgewerkt_op,
    model: r.model,
    model_ok: r.model_ok,
    mac_ok: r.mac_ok,
    reden: r.reden,
  }
}

export async function vraagTestAan(opslag: Opslag, id: string, nu = Date.now()) {
  await opslag.ruimOp(new Date(nu).toISOString())
  const uitkomst = await opslag.voegToe(id, new Date(nu + VERVAL_MS).toISOString())
  const rij = await opslag.haal(id)
  if (uitkomst === 'bezet') return { http: 409, body: { fout: 'andere_test_actief' } }
  return { http: uitkomst === 'ok' ? 201 : 200, body: { nieuw: uitkomst === 'ok', ...publiekeStatus(rij) } }
}

export async function testStatus(opslag: Opslag, id: string, nu = Date.now()) {
  await opslag.ruimOp(new Date(nu).toISOString())
  const rij = await opslag.haal(id)
  return { http: rij ? 200 : 404, body: publiekeStatus(rij) }
}

/** Hoofdkanaal: alleen een expliciete aanvraag leidt tot het openen van één raw-kanaal. */
export async function claimKanaal(opslag: Opslag, nu = Date.now()): Promise<string | null> {
  const nuIso = new Date(nu).toISOString()
  await opslag.ruimOp(nuIso)
  const id = await opslag.eersteMetStatus('aangevraagd', nuIso)
  if (!id) return null
  return (await opslag.zet(id, ['aangevraagd'], 'kanaal_aangevraagd')) ? id : null
}

export interface RawKanaal {
  vraag(cmd: string): Promise<string | null>
  stuur(data: string): void
}

/** Raw-kanaal: verifieer identiteit, print maximaal één keer. */
export async function verwerkRaw(opslag: Opslag, kanaal: RawKanaal, nu = Date.now(), striktUniek = false): Promise<Status | null> {
  const nuIso = new Date(nu).toISOString()
  await opslag.ruimOp(nuIso)
  const id = await opslag.eersteMetStatus('kanaal_aangevraagd', nuIso)
  if (!id || !(await opslag.zet(id, ['kanaal_aangevraagd'], 'verificatie'))) return null

  const product = await kanaal.vraag('! U1 getvar "device.product_name"\r\n')
  const mac = await kanaal.vraag('! U1 getvar "internal_wired.mac_addr"\r\n')
  if (product === null || mac === null) {
    await opslag.zet(id, ['verificatie'], 'fout_verificatie', { reden: 'geen_sgd_antwoord' })
    return 'fout_verificatie'
  }
  const kaal = isKaleZd411(product)
  const modelOk = isZd411d(product) || kaal
  const macOk = normMac(mac) === VERWACHT_MAC
  const model = product.slice(0, 40)
  if (!modelOk || !macOk) {
    await opslag.zet(id, ['verificatie'], 'geweigerd_identiteit', { model, model_ok: modelOk, mac_ok: macOk, reden: !modelOk ? 'model_wijkt_af' : 'mac_wijkt_af' })
    return 'geweigerd_identiteit'
  }
  if (kaal || striktUniek) {
    const uniek = await kanaal.vraag('! U1 getvar "device.unique_id"\r\n')
    if (uniek === null) {
      await opslag.zet(id, ['verificatie'], 'fout_verificatie', { model, model_ok: true, mac_ok: true, reden: 'geen_sgd_antwoord' })
      return 'fout_verificatie'
    }
    if (!gelijk(uniek.trim(), VERWACHT_UNIEK_ID)) {
      await opslag.zet(id, ['verificatie'], 'geweigerd_identiteit', { model, model_ok: true, mac_ok: true, reden: 'uniek_id_wijkt_af' })
      return 'geweigerd_identiteit'
    }
  }
  if (!(await opslag.zet(id, ['verificatie'], 'verzenden', { model, model_ok: true, mac_ok: true }))) return null
  try {
    kanaal.stuur(TEST_ZPL)
  } catch {
    await opslag.zet(id, ['verzenden'], 'onzeker', { reden: 'verzendfout' })
    return 'onzeker'
  }
  await opslag.zet(id, ['verzenden'], 'verzonden')
  return 'verzonden'
}
