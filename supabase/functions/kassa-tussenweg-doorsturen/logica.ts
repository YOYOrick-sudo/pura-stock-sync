// Pure helpers voor het doorsturen van kassaverkoop naar Tazza.
export const VESTIGINGEN = ["36864", "41121"] as const;

export function amsDag(d: Date): string {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Amsterdam" }).format(d);
}
export function plusDag(dag: string, n: number): string {
  const d = new Date(`${dag}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10);
}

/** Huidige + vorige werkdag + open dagen; alleen kalender vandaag-3 … vandaag; nieuwste eerst, max 3. */
export function kiesDagen(vandaag: string, open: string[], huidig: string = vandaag): { nu: string[]; later: string[] } {
  const grens = plusDag(vandaag, -3);
  const set = new Set([huidig, plusDag(huidig, -1), ...open].filter((d) => d >= grens && d <= vandaag));
  const alle = [...set].sort().reverse();
  return { nu: alle.slice(0, 3), later: alle.slice(3) };
}

const r2 = (n: unknown) => Math.round((Number(n) || 0) * 100) / 100;
const r3 = (n: unknown) => Math.round((Number(n) || 0) * 1000) / 1000;

export type UurRij = { uur: number; omzet_incl: unknown; omzet_excl: unknown; aantal_bonnen: unknown };
export type ProdRij = { lightspeed_product_id: string | null; productnaam: string | null; aantal: unknown; omzet_incl: unknown; omzet_excl: unknown };

export function bouwUren(rijen: UurRij[]) {
  const m = new Map<number, { uur: number; omzet_incl: number; omzet_excl: number | null; bonnen: number }>();
  for (const r of rijen) {
    const uur = Number(r.uur);
    if (!Number.isInteger(uur) || uur < 0 || uur > 23) continue;
    const b = m.get(uur) ?? { uur, omzet_incl: 0, omzet_excl: 0, bonnen: 0 };
    b.omzet_incl = r2(b.omzet_incl + (Number(r.omzet_incl) || 0));
    b.omzet_excl = r.omzet_excl == null || b.omzet_excl == null ? null : r2(b.omzet_excl + (Number(r.omzet_excl) || 0));
    b.bonnen += Math.round(Number(r.aantal_bonnen) || 0);
    m.set(uur, b);
  }
  return [...m.values()].sort((a, b) => a.uur - b.uur);
}

export function bouwProducten(rijen: ProdRij[]) {
  const m = new Map<string, { product_id?: string; naam: string; aantal: number; omzet_incl: number; omzet_excl: number }>();
  for (const r of rijen) {
    const pid = (r.lightspeed_product_id ?? "").trim();
    let naam = (r.productnaam ?? "").trim().slice(0, 120);
    if (!naam) naam = pid ? `Product ${pid}` : "Onbekend product";
    const k = pid ? `id:${pid}` : `naam:${naam}`;
    const b = m.get(k) ?? { ...(pid ? { product_id: pid } : {}), naam, aantal: 0, omzet_incl: 0, omzet_excl: 0 };
    b.aantal = r3(b.aantal + r3(r.aantal)); b.omzet_incl = r2(b.omzet_incl + (Number(r.omzet_incl) || 0)); b.omzet_excl = r2(b.omzet_excl + (Number(r.omzet_excl) || 0));
    m.set(k, b);
  }
  // Naamloze-id-regels: naam moet uniek zijn; met id mag een naam dubbel voorkomen.
  return [...m.values()].sort((a, b) => Math.abs(b.omzet_incl) - Math.abs(a.omzet_incl)).slice(0, 1000);
}

function amsDelen(iso: string) {
  return Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Amsterdam", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hourCycle: "h23" })
    .formatToParts(new Date(iso)).map((x) => [x.type, x.value]));
}
/** Werkdag + lokaal uur van een moment, met kanteluur. */
export function plaats(iso: string, kantelUur: number): { werkdag: string; uur: number } {
  const p = amsDelen(iso); const dag = `${p.year}-${p.month}-${p.day}`; const uur = Number(p.hour);
  return { werkdag: uur < kantelUur ? plusDag(dag, -1) : dag, uur };
}
export function huidigeWerkdag(nu: Date, kantelUur: number) { return plaats(nu.toISOString(), kantelUur).werkdag; }

/** Bouwt uren + producten per werkdag uit (gededupliceerde, gefilterde) Lightspeed-bonnen. */
export function bouwUitBonnen(bonnen: Iterable<any>, kantelUur: number, dagen: string[]) {
  const uren = new Map<string, UurRij[]>(); const prod = new Map<string, ProdRij[]>();
  for (const d of dagen) { uren.set(d, []); prod.set(d, []); }
  for (const r of bonnen) {
    const mod = r?.modificationDate;
    if (!mod || String(mod).startsWith("1970") || isNaN(new Date(mod).getTime())) continue;
    const { werkdag, uur } = plaats(mod, kantelUur);
    if (!uren.has(werkdag)) continue;
    uren.get(werkdag)!.push({ uur, omzet_incl: Number(r?.total ?? 0), omzet_excl: Number(r?.totalWithoutTax ?? r?.totalExcludingTax ?? 0), aantal_bonnen: 1 });
    for (const it of Array.isArray(r?.items) ? r.items : []) {
      const id = String(it?.prodId ?? it?.productId ?? it?.productName ?? "").trim();
      if (!id) continue;
      prod.get(werkdag)!.push({ lightspeed_product_id: id, productnaam: String(it?.productName ?? ""), aantal: Number(it?.amount ?? 0) || 0, omzet_incl: Number(it?.totalPrice ?? 0) || 0, omzet_excl: Number(it?.totalPriceWithoutVat ?? 0) || 0 });
    }
  }
  return dagen.map((dag) => ({ dag, uren: bouwUren(uren.get(dag)!), producten: bouwProducten(prod.get(dag)!) }));
}
