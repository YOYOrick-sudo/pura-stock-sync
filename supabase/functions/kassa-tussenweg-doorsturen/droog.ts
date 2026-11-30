// Droge run: telt Lightspeed-bonnen per werkdag op basis van modificationDate (sluitmoment).
// Stuurt niets naar Tazza en schrijft niets weg. Geen productnamen/gast-/personeelsdata.
import { geldigToken } from "../_shared/lightspeedToken.ts";
import { plusDag } from "./logica.ts";

const RECEIPTS_URL = "https://lightspeedapis.com/resto/rest/financial/receipt";
const PAGE = 50, MAX_PAGES = 500;
const STATUSSEN = ["PAID", "DONE", "ACCEPTED"]; // gelijk aan lightspeed-sync ('accepted')
export const KANTEL: Record<string, number> = { "36864": 6, "41121": 4 };
const wacht = (ms: number) => new Promise((r) => setTimeout(r, ms));
const r2 = (n: number) => Math.round(n * 100) / 100;

/** Werkdag = Amsterdamse lokale datum van ts minus kanteluur. */
export function werkdag(iso: string, kantelUur: number): string {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Amsterdam", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hourCycle: "h23" })
    .formatToParts(new Date(iso)).map((x) => [x.type, x.value]));
  const dag = `${p.year}-${p.month}-${p.day}`;
  return Number(p.hour) < kantelUur ? plusDag(dag, -1) : dag;
}

async function haalDag(token: string, dag: string): Promise<any[]> {
  const uit: any[] = []; let offset = 0;
  for (let pg = 0; pg < MAX_PAGES; pg++) {
    const url = `${RECEIPTS_URL}?date=${dag}&offset=${offset}&limit=${PAGE}`;
    let res: Response; let poging = 0; const backoff = [2000, 5000, 15000, 45000];
    while (true) {
      res = await fetch(url, { headers: { Authorization: `Bearer ${token}`, Accept: "application/json" } });
      if (res.ok) break;
      if (!(res.status === 429 || res.status >= 500) || poging >= backoff.length) throw new Error(`receipts_http_${res.status}`);
      const ra = Number(res.headers.get("Retry-After"));
      await wacht(ra > 0 ? ra * 1000 : backoff[poging++]);
    }
    const j = await res.json();
    const arr: any[] = Array.isArray(j) ? j : Array.isArray(j?.results) ? j.results : [];
    uit.push(...arr);
    if (arr.length < PAGE) break;
    offset += PAGE;
  }
  return uit;
}

/** Haalt bonnen voor haalDagen, statusfilter + dedup op receipt-ID. Zelfde ophaalwijze als de droge run. */
export async function haalBonnen(token: string, haalDagen: string[]): Promise<{ perId: Map<string, any>; ruw: number }> {
  const perId = new Map<string, any>(); let ruw = 0;
  for (const d of haalDagen) {
    for (const r of await haalDag(token, d)) {
      ruw++;
      if (!STATUSSEN.includes(String(r?.status ?? "").toUpperCase())) continue;
      perId.set(String(r.id), r);
    }
    await wacht(250);
  }
  return { perId, ruw };
}

export async function droogRun(admin: any, dagen: string[]) {
  const gesorteerd = [...dagen].sort();
  const haalDagen: string[] = [];
  for (let d = plusDag(gesorteerd[0], -1); d <= plusDag(gesorteerd.at(-1)!, 1); d = plusDag(d, 1)) haalDagen.push(d);
  const { data: kopp } = await admin.from("lightspeed_connections").select("vestiging,merchant_id").in("merchant_id", Object.keys(KANTEL));
  const resultaat: Record<string, unknown> = {};
  let speciaal: unknown = null;
  for (const vest of Object.keys(KANTEL)) {
    const k = (kopp ?? []).find((x: any) => x.merchant_id === vest);
    if (!k) { resultaat[vest] = { fout: "geen_koppeling" }; continue; }
    const tok = await geldigToken(admin, k.vestiging);
    if ("error" in tok) { resultaat[vest] = { fout: tok.error }; continue; }
    let perId = new Map<string, any>(); let ruw = 0, zonderMod = 0;
    try {
      ({ perId, ruw } = await haalBonnen(tok.token, haalDagen));
    } catch (e) { resultaat[vest] = { fout: String((e as Error).message) }; continue; }
    const perDag: Record<string, { bonnen: number; incl: number; excl: number }> = {};
    for (const d of gesorteerd) perDag[d] = { bonnen: 0, incl: 0, excl: 0 };
    const laat: { id: string; creationDate: string; modificationDate: string }[] = [];
    for (const [id, r] of perId) {
      const mod = r?.modificationDate, cre = r?.creationDate;
      if (!mod || String(mod).startsWith("1970")) { zonderMod++; continue; }
      const wd = werkdag(mod, KANTEL[vest]);
      if (perDag[wd]) { perDag[wd].bonnen++; perDag[wd].incl += Number(r?.total ?? 0); perDag[wd].excl += Number(r?.totalWithoutTax ?? r?.totalExcludingTax ?? 0); }
      if (cre && new Date(mod).getTime() - new Date(cre).getTime() > 86_400_000) laat.push({ id, creationDate: cre, modificationDate: mod });
      if (vest === "36864" && id === "415073673") speciaal = { id, creationDate: cre, modificationDate: mod, werkdag: wd };
    }
    for (const d of gesorteerd) { perDag[d].incl = r2(perDag[d].incl); perDag[d].excl = r2(perDag[d].excl); }
    resultaat[vest] = { kanteluur: KANTEL[vest], opgehaalde_dagen: haalDagen, ruwe_bonnen: ruw, unieke_bonnen_na_statusfilter: perId.size, zonder_modificationDate: zonderMod, per_werkdag: perDag, mod_meer_dan_24u_na_creatie: { aantal: laat.length, bonnen: laat } };
  }
  console.log(`tussenweg droog: dagen=${gesorteerd.join(",")}`);
  return { droog: true, dagen: gesorteerd, vestigingen: resultaat, bon_415073673: speciaal ?? "niet gevonden in opgehaald venster" };
}
