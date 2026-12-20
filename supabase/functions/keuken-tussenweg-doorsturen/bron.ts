// Alleen-lezen toegang tot Lightspeed L-Series voor de keukenbonnen, met cache in keuken_tussenweg_cache.
// Deze module doet uitsluitend GET-verzoeken: er wordt nooit iets aangemaakt of gewijzigd in Lightspeed.
const API = "https://lightspeedapis.com/resto";
const wacht = (ms: number) => new Promise((r) => setTimeout(r, ms));
const TAFELS_TTL = 12 * 3_600_000, TAFELS_MIS_PAUZE = 10 * 60_000, GROEPEN_TTL = 6 * 3_600_000;

export type Lees = (pad: string) => Promise<{ status: number; json: any }>;

export function lezer(token: string): Lees {
  return async (pad) => {
    for (let poging = 0; ; poging++) {
      const r = await fetch(`${API}${pad}`, { method: "GET", headers: { Authorization: `Bearer ${token}`, Accept: "application/json" }, signal: AbortSignal.timeout(20_000) });
      if ((r.status === 429 || r.status >= 500) && poging < 2) { await r.body?.cancel(); await wacht(1500 * (poging + 1)); continue; }
      let json: any = null; try { json = await r.json(); } catch { /* geen json */ }
      return { status: r.status, json };
    }
  };
}

const rijen = (j: any): any[] => Array.isArray(j) ? j : Array.isArray(j?.results) ? j.results : Array.isArray(j?.data) ? j.data : [];

async function allePaginas(lees: Lees, pad: string, grootte = 100, max = 50): Promise<{ lijst: any[]; aanroepen: number }> {
  const lijst: any[] = []; let aanroepen = 0;
  for (let p = 0; p < max; p++) {
    const r = await lees(`${pad}${pad.includes("?") ? "&" : "?"}amount=${grootte}&offset=${p * grootte}`); aanroepen++;
    if (r.status !== 200) throw new Error(`lightspeed_${r.status}`);
    const deel = rijen(r.json); lijst.push(...deel);
    if (deel.length < grootte) break;
  }
  return { lijst, aanroepen };
}

export async function haalBonnen(lees: Lees, dagen: string[]): Promise<Map<string, any>> {
  const perId = new Map<string, any>();
  for (const d of dagen) for (const r of (await allePaginas(lees, `/rest/financial/receipt?date=${d}`, 50, 200)).lijst) if (r?.id != null) perId.set(String(r.id), r);
  return perId;
}

async function cacheLees(sb: any, sleutel: string): Promise<any | null> {
  const { data } = await sb.from("keuken_tussenweg_cache").select("waarde").eq("sleutel", sleutel).maybeSingle();
  return data?.waarde ?? null;
}
export async function cacheSchrijf(sb: any, sleutel: string, waarde: unknown) {
  await sb.from("keuken_tussenweg_cache").upsert({ sleutel, waarde, bijgewerkt_op: new Date().toISOString() });
}
export { cacheLees };

/** Tafellijst (tableId → naam) uit de cache; Lightspeed alleen bij een verlopen cache of een onbekende tafel. */
export async function tafels(sb: any, lees: Lees, merchant: string, nodig: string[], nu = Date.now()): Promise<Map<string, string>> {
  const sleutel = `tafels:${merchant}`;
  let c = await cacheLees(sb, sleutel) as { kaart: Record<string, string>; opgehaald: number; aanroepen: number; verversingen: number } | null;
  const mist = !!c && nodig.some((id) => !(id in c!.kaart));
  if (!c || nu - c.opgehaald > TAFELS_TTL || (mist && nu - c.opgehaald > TAFELS_MIS_PAUZE)) {
    const kaart: Record<string, string> = {}; let aanroepen = 0;
    const vloeren = await allePaginas(lees, "/rest/core/floor?visible=false"); aanroepen += vloeren.aanroepen;
    for (const v of vloeren.lijst) {
      if (v?.id == null) continue;
      const t = await allePaginas(lees, `/rest/core/floor/${encodeURIComponent(String(v.id))}/table?visible=false`); aanroepen += t.aanroepen;
      for (const x of t.lijst) if (x?.id != null && x?.name) kaart[String(x.id)] = String(x.name).trim().slice(0, 60);
    }
    c = { kaart, opgehaald: nu, aanroepen: (c?.aanroepen ?? 0) + aanroepen, verversingen: (c?.verversingen ?? 0) + 1 };
    await cacheSchrijf(sb, sleutel, c);
  }
  return new Map(Object.entries(c.kaart));
}

export type Groepen = { groepen: { id: number; naam: string; producten: number }[]; product: Record<string, number[]>; opgehaald: number };

/** Productgroepen en product → groep, uit de cache (6 uur). */
export async function groepen(sb: any, lees: Lees, merchant: string, nu = Date.now(), vers = false): Promise<Groepen> {
  const sleutel = `groepen:${merchant}`;
  const c = await cacheLees(sb, sleutel) as Groepen | null;
  if (c && !vers && nu - c.opgehaald < GROEPEN_TTL && Object.values(c.product).every(Array.isArray)) return c;
  const uit: Groepen = { groepen: [], product: {}, opgehaald: nu };
  for (const g of (await allePaginas(lees, "/rest/inventory/productgroup")).lijst) {
    const id = Number(g?.id); if (!Number.isFinite(id)) continue;
    const producten = (await allePaginas(lees, `/rest/inventory/productgroup/${id}/product`)).lijst;
    for (const p of producten) if (p?.id != null) (uit.product[String(p.id)] ??= []).push(id);
    uit.groepen.push({ id, naam: String(g?.name ?? "").trim().slice(0, 80), producten: producten.length });
    await wacht(400);
  }
  await cacheSchrijf(sb, sleutel, uit);
  return uit;
}

const GEVOELIG = /key|token|secret|pass|mac|serial|address|ip$|^ip|host|url|mail|phone/i;
const snoei = (o: any) => o && typeof o === "object" ? Object.fromEntries(Object.entries(o).filter(([k, v]) => !GEVOELIG.test(k) && ["string", "number", "boolean"].includes(typeof v)).map(([k, v]) => [k, typeof v === "string" ? v.slice(0, 80) : v])) : null;

/** Alleen-lezen meting: groepen, tafels, webhooks, printers en de vulling van bonvelden. Geen namen van gasten, geen bedragen. */
export async function inspectie(sb: any, lees: Lees, merchant: string, dagen: string[]) {
  const g = await groepen(sb, lees, merchant);
  const t = await tafels(sb, lees, merchant, []);
  const wh = await lees("/rest/v1/webhooks/subscriptions");
  const webhooks = { http: wh.status, abonnementen: rijen(wh.json).map((w) => ({ id: w?.id, type: w?.type, verlengen_vanaf: w?.renewalTime, verloopt: w?.expirationTime })) };
  // De openbare L-Series API kent geen printer-eindpunt; deze paden zijn alleen-lezen geprobeerd en bestaan niet (404).
  const printers: Record<string, unknown> = {};
  for (const pad of ["/rest/core/printer", "/rest/core/device"]) { const r = await lees(pad); printers[pad] = r.status === 200 ? { http: 200, items: rijen(r.json).slice(0, 40).map(snoei) } : { http: r.status }; }
  const bonnen = await haalBonnen(lees, dagen);
  const tel = (m: Record<string, number>, k: unknown) => { const s = String(k); m[s] = (m[s] ?? 0) + 1; };
  const status: Record<string, number> = {}, type: Record<string, number> = {}, gang: Record<string, number> = {}, bezorg: Record<string, number> = {};
  const bonVelden = new Set<string>(), regelVelden = new Set<string>(), toevoegVelden = new Set<string>();
  let regels = 0, vrijeAanslag = 0, metInfo = 0, metToevoeging = 0, onderregels = 0, nietVerstuurd = 0, onbekendProduct = 0;
  const infoPerProduct = new Map<string, Set<string>>(); const infoVoorbeelden = new Set<string>();
  for (const r of bonnen.values()) {
    tel(status, r.status); tel(type, r.type); Object.keys(r).forEach((k) => bonVelden.add(k));
    if (["delivery", "takeaway", "takeaway_simple"].includes(String(r.type))) {
      tel(bezorg, "bonnen"); if (Number(r.sequentialId) > 0) tel(bezorg, "sequentialId_gevuld"); if (Number(r.sequenceNumber) > 0) tel(bezorg, "sequenceNumber_gevuld");
      if (typeof r.deliveryDate === "string" && !r.deliveryDate.startsWith("1970")) tel(bezorg, "deliveryDate_gevuld");
    }
    nietVerstuurd += Array.isArray(r.actionItems) ? r.actionItems.length : 0;
    for (const it of Array.isArray(r.items) ? r.items : []) {
      regels++; Object.keys(it).forEach((k) => regelVelden.add(k)); tel(gang, it.course);
      if (!(Number(it.prodId) > 0)) vrijeAanslag++; else if (!(String(it.prodId) in g.product)) onbekendProduct++;
      if (Number(it.parentId) > 0) onderregels++;
      if (Array.isArray(it.modifierValues) && it.modifierValues.length) { metToevoeging++; Object.keys(it.modifierValues[0] ?? {}).forEach((k) => toevoegVelden.add(k)); }
      const info = String(it.info ?? "").trim();
      if (info) { metInfo++; if (infoVoorbeelden.size < 8) infoVoorbeelden.add(info.slice(0, 30)); const k = String(it.prodId); (infoPerProduct.get(k) ?? infoPerProduct.set(k, new Set()).get(k)!).add(info); }
    }
  }
  return {
    merchant, groepen: g.groepen, producten_met_groep: Object.keys(g.product).length, tafels: t.size, webhooks, printers,
    bonnen: { dagen, aantal: bonnen.size, status, type, velden: [...bonVelden].sort(), afhaal_bezorg: bezorg },
    regels: { aantal: regels, velden: [...regelVelden].sort(), toevoeging_velden: [...toevoegVelden].sort(), gang, vrije_aanslag: vrijeAanslag, product_zonder_groep: onbekendProduct, onderregels, met_toevoeging: metToevoeging, met_info: metInfo,
      producten_met_wisselende_info: [...infoPerProduct.values()].filter((s) => s.size > 1).length, producten_met_info: infoPerProduct.size, info_voorbeelden: [...infoVoorbeelden], nog_niet_naar_keuken: nietVerstuurd },
  };
}
