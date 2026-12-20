// Pure vertaling van Lightspeed L-Series bonnen naar de Tazza keukenbon v1.
// Er gaan nooit bedragen, btw, betaling, klant, medewerker of bon-opmerkingen mee.

/** Fase 1: uitsluitend de Tazza Proefzaak. Een ander doel vraagt een tweede ja van Yorick én een codewijziging. */
export const DOEL_TOEGESTAAN: readonly string[] = ["900000001"];
export const BRONNEN = { Midsland: "36864", West: "41121" } as const;
export type Bron = keyof typeof BRONNEN;

/** Lightspeed-productgroepen die als keuken tellen, per kassa. Drank staat er bewust niet in. */
// Voorstel op basis van de groepsnamen (20 dec 2026); Yorick bevestigt de lijst vóór Midsland of Daily live gaat.
export const KEUKENGROEPEN: Record<string, readonly number[]> = {
  // Midsland: ontbijt, lunch/soep, fingerfood, bowls/burgers, specials, zoet uit de keuken en de menugangen.
  "36864": [4278590, 3236318, 3236326, 3236327, 4347231, 4347232, 4367065, 4216372, 4348133, 4344497, 4344500, 4344499,
    4313095, 4367926, 4367928, 4367929, 4313411, 4313412, 4313413, 4339613],
  // Daily: ontbijt, sandwiches, bowls/burgers en soep.
  "41121": [4175548, 4221493, 4221487, 4346564, 4346565, 4346566, 4346567, 4372880],
};

export const MAX_BONNEN = 200, MAX_REGELS = 300, MAX_BYTES = 1_000_000;
const OPEN = new Set(["NEW", "ACCEPTED", "WAITINGFORPAYMENT", "INPROGRESS"]);
const BETAALD = new Set(["PAID", "DONE"]);
const BESTELWIJZE: Record<string, Keukenbon["bestelwijze"]> = {
  restaurant: "tafel", bar: "tafel", tab: "tafel", takeaway: "afhalen", takeaway_simple: "afhalen", delivery: "bezorgen",
};

export type Groep = { id: string; naam: string };
export type Regel = {
  id: string; moeder_regel_id: string | null; product_id: string | null; naam: string; aantal: number;
  gang: number | null; verstuurd_op: string; toevoegingen: { naam: string; aantal: number; vrij: boolean }[]; groep: Groep | null;
};
export type Keukenbon = {
  id: string; soort: "bon" | "deelbon" | "annulering"; moeder_id: string | null;
  tafel_id: string | null; tafel_naam: string | null; gasten: number; geopend_op: string; gewijzigd_op: string;
  status: "open" | "afgerekend" | "verwijderd"; bestelwijze: "tafel" | "afhalen" | "bezorgen" | "onbekend";
  bonnummer: string | null; gewenst_op: string | null; regels: Regel[];
};
export type Context = {
  nu: number;
  tafels: Map<string, string>;
  /** product-id → alle productgroepen van dat product */
  product: Map<string, { id: number; naam: string }[]>;
  keuken: Set<number>;
};

/** ISO met tijdzone; leeg/1970/ongeldig → null. Met `plafond` nooit later dan dat moment. */
export function iso(t: unknown, plafond?: number): string | null {
  if (typeof t !== "string" || !t || t.startsWith("1970")) return null;
  const ms = new Date(t).getTime();
  if (isNaN(ms) || ms < 946_684_800_000) return null;
  return new Date(plafond != null ? Math.min(ms, plafond) : ms).toISOString();
}

const tekst = (v: unknown, max: number) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, max);
const idOfNull = (v: unknown) => { const n = Number(v); return Number.isFinite(n) && n > 0 ? String(Math.trunc(n)) : null; };

function toevoegingen(it: any): Regel["toevoegingen"] {
  const uit: Regel["toevoegingen"] = [];
  for (const m of Array.isArray(it?.modifierValues) ? it.modifierValues : []) {
    const naam = tekst(m?.name, 120);
    if (naam) uit.push({ naam, aantal: 1, vrij: false });
  }
  // Getypte opmerking van de bediening bij deze regel.
  // Gemeten 20 dec 2026: `info` bevat ook losse cijfercodes; die zijn geen opmerking en gaan niet mee.
  const vrij = tekst(it?.info, 200);
  if (/\p{L}/u.test(vrij)) uit.push({ naam: vrij, aantal: 1, vrij: true });
  return uit;
}

/** Alleen keukenregels: product in een keukengroep, een vrije aanslag (prodId 0), of een onderregel van zo'n regel. */
export function bouwRegels(items: unknown, bonGewijzigd: string, c: Context): Regel[] {
  const lijst: any[] = Array.isArray(items) ? items.filter((x) => idOfNull(x?.id)) : [];
  const groepVan = (it: any): { mee: boolean; groep: Groep | null } => {
    const pid = idOfNull(it?.prodId);
    if (!pid) return { mee: true, groep: null };
    const g = (c.product.get(pid) ?? []).find((x) => c.keuken.has(x.id));
    if (!g) return { mee: false, groep: null };
    return { mee: true, groep: { id: String(g.id), naam: g.naam } };
  };
  const ids = new Set(lijst.map((x) => idOfNull(x.id)!));
  const gekozen = new Map<string, Groep | null>();
  for (const it of lijst) { // hoofdregels
    const moeder = idOfNull(it.parentId);
    if (moeder && ids.has(moeder)) continue;
    const g = groepVan(it);
    if (g.mee) gekozen.set(idOfNull(it.id)!, g.groep);
  }
  const uit: Regel[] = [];
  for (const it of lijst) {
    const id = idOfNull(it.id)!; let moeder = idOfNull(it.parentId);
    if (moeder && !ids.has(moeder)) moeder = null;
    let groep: Groep | null;
    if (moeder) { // onderregel volgt de hoofdregel
      if (!gekozen.has(moeder)) continue;
      groep = groepVan(it).groep ?? gekozen.get(moeder) ?? null;
    } else {
      if (!gekozen.has(id)) continue;
      groep = gekozen.get(id) ?? null;
    }
    const naam = tekst(it.productName, 120); const aantal = Number(it.amount);
    if (!naam || !Number.isFinite(aantal)) continue;
    const gang = Number(it.course);
    uit.push({
      id, moeder_regel_id: moeder, product_id: idOfNull(it.prodId), naam, aantal,
      gang: Number.isInteger(gang) && gang >= 0 && gang <= 99 ? gang : null,
      verstuurd_op: iso(it.sentDate, c.nu) ?? iso(it.creationDate, c.nu) ?? bonGewijzigd,
      toevoegingen: toevoegingen(it), groep,
    });
  }
  return uit.slice(0, MAX_REGELS);
}

/** Eén Lightspeed-bon → keukenbon, of null als hij niet (meer) op de pas hoort. */
export function bouwBon(r: any, c: Context): Keukenbon | null {
  const id = idOfNull(r?.id); if (!id) return null;
  const type = String(r?.type ?? "").toLowerCase();
  if (type === "void" || type === "voided") return null;
  const st = String(r?.status ?? "").toUpperCase();
  const status = OPEN.has(st) ? "open" : BETAALD.has(st) ? "afgerekend" : null;
  if (!status) return null;
  const gewijzigd = iso(r.modificationDate, c.nu) ?? iso(r.creationDate, c.nu); if (!gewijzigd) return null;
  const regels = bouwRegels(r.items, gewijzigd, c);
  if (regels.length === 0) return null;
  const moeder = idOfNull(r.parentId); const tafel = idOfNull(r.tableId);
  const gasten = Math.trunc(Number(r.numberOfCustomers));
  const nr = idOfNull(r.sequenceNumber) ?? idOfNull(r.sequentialId);
  return {
    id, soort: moeder ? "deelbon" : "bon", moeder_id: moeder,
    tafel_id: tafel, tafel_naam: tafel ? c.tafels.get(tafel) ?? null : null,
    gasten: Number.isFinite(gasten) && gasten > 0 ? gasten : 0,
    geopend_op: iso(r.creationDate, c.nu) ?? gewijzigd, gewijzigd_op: gewijzigd, status,
    bestelwijze: BESTELWIJZE[type] ?? "onbekend",
    bonnummer: nr ? nr.slice(0, 20) : null, gewenst_op: iso(r.deliveryDate),
    regels,
  };
}

/** Stand: alle open bonnen plus bonnen die het laatste uur zijn afgerekend. Nieuwste eerst, binnen de grenzen. */
export function bouwStand(bonnen: Iterable<any>, c: Context): Keukenbon[] {
  const uur = c.nu - 3_600_000; const uit = new Map<string, Keukenbon>();
  for (const r of bonnen) {
    const b = bouwBon(r, c); if (!b) continue;
    if (b.status === "afgerekend" && new Date(b.gewijzigd_op).getTime() < uur) continue;
    uit.set(b.id, b);
  }
  return [...uit.values()].sort((a, b) => b.gewijzigd_op.localeCompare(a.gewijzigd_op)).slice(0, MAX_BONNEN);
}

export function zending(vestiging: string, soort: "bonnen" | "stand", bonnen: Keukenbon[], nu: number) {
  const maak = (b: Keukenbon[]) => ({ versie: 1, vestiging, verstuurd_op: new Date(nu).toISOString(), soort, bonnen: b });
  let lijst = bonnen; const enc = new TextEncoder();
  while (lijst.length > 0 && enc.encode(JSON.stringify(maak(lijst))).length > MAX_BYTES) lijst = lijst.slice(0, Math.ceil(lijst.length / 2) - (lijst.length === 1 ? 1 : 0));
  return maak(lijst);
}

/** Amsterdamse kalenderdagen waarop bonnen van deze dienst kunnen staan (vóór het kanteluur ook gisteren). */
export function standDagen(nu: Date, kantelUur: number): string[] {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Amsterdam", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hourCycle: "h23" })
    .formatToParts(nu).map((x) => [x.type, x.value]));
  const dag = `${p.year}-${p.month}-${p.day}`;
  if (Number(p.hour) >= kantelUur) return [dag];
  const d = new Date(`${dag}T12:00:00Z`); d.setUTCDate(d.getUTCDate() - 1);
  return [d.toISOString().slice(0, 10), dag];
}
