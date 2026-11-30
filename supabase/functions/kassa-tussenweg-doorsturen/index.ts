import { createClient } from "npm:@supabase/supabase-js@2";
import { droogRun, haalBonnen, KANTEL } from "./droog.ts";
import { geldigToken } from "../_shared/lightspeedToken.ts";
import { VESTIGINGEN, amsDag, plusDag, bouwUitBonnen, huidigeWerkdag, kiesDagen } from "./logica.ts";

const DOEL = "https://nqhzgefqrohpirjabewu.supabase.co/functions/v1/kassa-tussenweg";
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { "Content-Type": "application/json" } });
const wacht = (ms: number) => new Promise((r) => setTimeout(r, ms));

type Dag = { dag: string; opgehaald_op: string; uren: unknown[]; producten: unknown[] };

async function post(geheim: string, body: unknown): Promise<{ status: number; fout?: string; antwoord?: unknown }> {
  try {
    const res = await fetch(DOEL, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-tazza-tussenweg": geheim },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(25_000),
    });
    let fout: string | undefined; let antwoord: unknown;
    try { const j = await res.json(); fout = typeof j?.fout === "string" ? j.fout : undefined; if (j && typeof j === "object") antwoord = { dagen: j.dagen, ouder: j.ouder }; } catch { /* geen json */ }
    return { status: res.status, fout, antwoord };
  } catch { return { status: 0 }; }
}

/** Haalt bonnen D-1 … D+1 rond de werkdagen en bouwt per werkdag uren/producten (modificationDate-regel). */
async function bouwDagen(sb: any, naam: string, vest: string, dagen: string[]): Promise<Dag[]> {
  const tok = await geldigToken(sb, naam);
  if ("error" in tok) throw new Error("token");
  const s = [...dagen].sort(); const haal: string[] = [];
  for (let d = plusDag(s[0], -1); d <= plusDag(s.at(-1)!, 1); d = plusDag(d, 1)) haal.push(d);
  const opgehaald = new Date().toISOString();
  const { perId } = await haalBonnen(tok.token, haal);
  return bouwUitBonnen(perId.values(), KANTEL[vest], dagen).map((d) => ({ ...d, opgehaald_op: opgehaald }));
}

async function verstuur(geheim: string, vest: string, dagen: Dag[]) {
  const body = (d: Dag[]) => ({ versie: 1, vestiging: vest, verstuurd_op: new Date().toISOString(), dagen: d });
  let r = await post(geheim, body(dagen));
  if (r.status === 0 || r.status >= 500 && r.status !== 503) { await wacht(60_000); r = await post(geheim, body(dagen)); }
  if (r.status !== 413) return { status: r.status, fout: r.fout, antwoord: r.antwoord, mislukt: r.status === 200 ? [] : dagen.map((d) => d.dag) };
  // Te groot: één dag per verzoek.
  const mislukt: string[] = []; let laatste = 413; let fout: string | undefined;
  for (const d of dagen) { const x = await post(geheim, body([d])); laatste = x.status; fout = x.fout ?? fout; if (x.status !== 200) mislukt.push(d.dag); }
  return { status: laatste, fout, mislukt };
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return json({ fout: "alleen POST" }, 405);
  const url = Deno.env.get("SUPABASE_URL"); const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !service) return json({ fout: "serverconfiguratie ontbreekt" }, 500);
  const cron = Deno.env.get("CRON_SYNC_TOKEN") ?? "";
  const isCron = cron.length > 0 && (req.headers.get("x-sync-token") ?? "") === cron;
  const isService = (req.headers.get("Authorization") ?? "") === `Bearer ${service}`;
  if (!isCron && !isService) return json({ fout: "niet toegestaan" }, 401);
  let herstart = false; let b: any = null; let opnieuw = false;
  try { b = await req.json(); herstart = b?.herstart === true; opnieuw = b?.opnieuw === true; } catch { /* leeg */ }
  if (b?.droog === true) {
    const dagen = Array.isArray(b.dagen) ? b.dagen.filter((d: unknown) => typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d)) : [];
    if (dagen.length === 0 || dagen.length > 7) return json({ fout: "dagen: 1-7 datums YYYY-MM-DD" }, 400);
    const sbDroog = createClient(url, service, { auth: { persistSession: false, autoRefreshToken: false } });
    return json(await droogRun(sbDroog, dagen));
  }

  const geheim = Deno.env.get("TAZZA_TUSSENWEG_GEHEIM");
  if (!geheim) { console.log("tussenweg: geheim ontbreekt"); return json({ resultaat: "geheim_ontbreekt" }); }

  const sb = createClient(url, service, { auth: { persistSession: false, autoRefreshToken: false } });
  if (herstart) await sb.from("tazza_tussenweg_staat").update({ gestopt: null, updated_at: new Date().toISOString() }).eq("gestopt", "geheim");
  const { data: staat } = await sb.from("tazza_tussenweg_staat").select("vestiging,gestopt,open_dagen");
  const st = new Map((staat ?? []).map((s: any) => [s.vestiging, s]));
  if (st.get("*")?.gestopt === "geheim") { console.log("tussenweg: gestopt wegens 401 geheim"); return json({ resultaat: "gestopt_geheim" }); }
  const { data: kopp } = await sb.from("lightspeed_connections").select("vestiging,merchant_id").in("merchant_id", [...VESTIGINGEN]);
  const vandaag = amsDag(new Date());
  const uitkomst: Record<string, unknown> = {};

  await Promise.all(VESTIGINGEN.map(async (vest) => {
    const t0 = Date.now();
    const s = st.get(vest);
    if (s?.gestopt === "voorrang_eigen_koppeling") { uitkomst[vest] = "gestopt_eigen_koppeling"; return; }
    const k = (kopp ?? []).find((x: any) => x.merchant_id === vest);
    if (!k) { console.log(`tussenweg: ${vest} geen koppeling`); uitkomst[vest] = "geen_koppeling"; return; }
    const grens = plusDag(vandaag, -3);
    const openGeldig = ((s?.open_dagen ?? []) as string[]).filter((d) => d >= grens && d <= vandaag);
    // Handmatige herzending: alle dagen vandaag-3 … vandaag, max 3 per verzoek.
    const groepen: string[][] = [];
    let later: string[] = [];
    if (opnieuw) {
      const alle = [0, 1, 2, 3].map((n) => plusDag(vandaag, -n));
      groepen.push(alle.slice(0, 3), alle.slice(3));
      later = openGeldig;
    } else {
      const k2 = kiesDagen(vandaag, openGeldig, huidigeWerkdag(new Date(), KANTEL[vest]));
      groepen.push(k2.nu); later = k2.later;
    }
    let alleDagen: Dag[] = [];
    try { alleDagen = await bouwDagen(sb, k.vestiging, vest, groepen.flat()); }
    catch { console.log(`tussenweg: ${vest} lezen mislukt`); uitkomst[vest] = "lezen_mislukt"; return; }
    const resultaten: unknown[] = []; let r: any = { status: 0, mislukt: [] as string[] }; const mislukt: string[] = [];
    for (const g of groepen) {
      const dagen = alleDagen.filter((d) => g.includes(d.dag));
      if (dagen.length === 0) continue;
      const t1 = Date.now();
      r = await verstuur(geheim, vest, dagen);
      console.log(`tussenweg: ${vest} dagen=${dagen.map((d) => d.dag).join(",")} status=${r.status} duur=${Date.now() - t1}ms`);
      if (r.status === 400) console.log(`tussenweg: vorm 400 voor ${vest}`);
      resultaten.push({ dagen: dagen.map((d) => d.dag), status: r.status, ...(r.antwoord ? { antwoord: r.antwoord } : {}) });
      if (r.status !== 400) mislukt.push(...r.mislukt);
      if (r.status === 401 || r.status === 409) break;
    }
    if (resultaten.length === 0) { uitkomst[vest] = "geen_dagen"; return; }
    r = { ...r, mislukt };
    void t0;
    let gestopt: string | null = null;
    if (r.status === 401) gestopt = "geheim";
    if (r.status === 409) gestopt = "voorrang_eigen_koppeling";
    // 400: zelfde body niet opnieuw proberen; overige fouten: volgende ronde opnieuw.
    const open = r.status === 400 ? later : [...new Set([...later, ...r.mislukt])];
    await sb.from("tazza_tussenweg_staat").upsert({ vestiging: gestopt === "geheim" ? "*" : vest, gestopt, open_dagen: gestopt === "geheim" ? [] : open, updated_at: new Date().toISOString() });
    if (gestopt === "geheim") await sb.from("tazza_tussenweg_staat").upsert({ vestiging: vest, gestopt: null, open_dagen: open, updated_at: new Date().toISOString() });
    uitkomst[vest] = opnieuw ? resultaten : r.status;
  }));
  return json({ resultaat: uitkomst });
});
