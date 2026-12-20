// Stuurt de keukenregels van open Lightspeed-bonnen naar het keukenscherm van Tazza (keukenbon v1).
// Fase 1: uitsluitend naar de Tazza Proefzaak. Leest alleen uit Lightspeed; logt nooit geheim, doel of inhoud.
import { createClient } from "npm:@supabase/supabase-js@2";
import { z } from "npm:zod@3";
import { geldigToken } from "../_shared/lightspeedToken.ts";
import { BRONNEN, bouwStand, type Context, DOEL_TOEGESTAAN, KEUKENGROEPEN, standDagen, zending } from "./logica.ts";
import { cacheLees, cacheSchrijf, groepen, haalBonnen, inspectie, lezer, tafels } from "./bron.ts";

const DOEL = "https://nqhzgefqrohpirjabewu.supabase.co/functions/v1/keuken-tussenweg";
const KANTEL: Record<string, number> = { "36864": 6, "41121": 4 };
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { "Content-Type": "application/json" } });
const Body = z.object({ actie: z.enum(["stand", "inspectie"]), bron: z.enum(["Midsland", "West"]).default("Midsland") }).strict();
const getal = (v: unknown) => typeof v === "number" && Number.isFinite(v) ? v : undefined;

Deno.serve(async (req) => {
  if (req.method !== "POST") return json({ fout: "alleen POST" }, 405);
  const url = Deno.env.get("SUPABASE_URL"); const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !service) return json({ fout: "serverconfiguratie ontbreekt" }, 500);
  const cron = Deno.env.get("CRON_SYNC_TOKEN") ?? "";
  const isCron = cron.length > 0 && (req.headers.get("x-sync-token") ?? "") === cron;
  const isService = (req.headers.get("Authorization") ?? "") === `Bearer ${service}`;
  if (!isCron && !isService) return json({ fout: "niet toegestaan" }, 401);
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ fout: parsed.error.flatten().fieldErrors }, 400);
  const { actie, bron } = parsed.data; const merchant = BRONNEN[bron];

  const sb = createClient(url, service, { auth: { persistSession: false, autoRefreshToken: false } });
  try {
    const tok = await geldigToken(sb, bron);
    if ("error" in tok) return json({ resultaat: "geen_kassatoegang" });
    const lees = lezer(tok.token); const nu = Date.now();
    const dagen = standDagen(new Date(nu), KANTEL[merchant]);

    if (actie === "inspectie") return json(await inspectie(sb, lees, merchant, dagen));

    const geheim = Deno.env.get("TAZZA_TUSSENWEG_GEHEIM"); const doel = Deno.env.get("TAZZA_KEUKEN_VESTIGING") ?? "";
    if (!geheim || !doel) return json({ resultaat: "niet_ingericht" });
    if (!DOEL_TOEGESTAAN.includes(doel)) { console.log("keuken-tussenweg: doel niet toegestaan in fase 1"); return json({ resultaat: "doel_niet_toegestaan" }); }
    const keuken = new Set(KEUKENGROEPEN[merchant]);
    if (keuken.size === 0) return json({ resultaat: "keukengroepen_niet_ingesteld" });

    const g = await groepen(sb, lees, merchant, nu);
    const naam = new Map(g.groepen.map((x) => [x.id, x.naam]));
    const bonnen = [...(await haalBonnen(lees, dagen)).values()];
    const tafelIds = [...new Set(bonnen.map((b) => Number(b?.tableId)).filter((n) => n > 0).map(String))];
    const c: Context = {
      nu, keuken, tafels: await tafels(sb, lees, merchant, tafelIds, nu),
      product: new Map(Object.entries(g.product).map(([pid, ids]) => [pid, ids.map((id) => ({ id, naam: naam.get(id) ?? "" }))])),
    };
    const stand = bouwStand(bonnen, c);
    let status = 0; let antwoord: Record<string, unknown> = {};
    try {
      const res = await fetch(DOEL, { method: "POST", headers: { "Content-Type": "application/json", "x-tazza-tussenweg": geheim }, body: JSON.stringify(zending(doel, "stand", stand, nu)), signal: AbortSignal.timeout(20_000) });
      status = res.status;
      const j = await res.json().catch(() => null);
      if (j && typeof j === "object") antwoord = { verwerkt: getal(j.verwerkt), overgeslagen: getal(j.overgeslagen) ?? (j.overgeslagen === "module_uit" ? "module_uit" : undefined), gesloten: getal(j.gesloten), buiten_vorm: getal(j.buiten_vorm), niet_verwerkt: getal(j.niet_verwerkt), veld: status === 400 && typeof j.veld === "string" ? j.veld.slice(0, 80) : status === 400 && typeof j.fout === "string" ? j.fout.slice(0, 80) : undefined };
    } catch { status = 0; }
    const oud = (await cacheLees(sb, "teller")) ?? {};
    await cacheSchrijf(sb, "teller", { standen: (oud.standen ?? 0) + 1, gelukt: (oud.gelukt ?? 0) + (status === 200 ? 1 : 0), bon_buiten_vorm: (oud.bon_buiten_vorm ?? 0) + (getal(antwoord.buiten_vorm) ?? 0), laatste_status: status, laatste_op: new Date(nu).toISOString() });
    console.log(`keuken-tussenweg: stand status=${status} bonnen=${stand.length} regels=${stand.reduce((n, b) => n + b.regels.length, 0)} duur=${Date.now() - nu}ms`);
    return json({ resultaat: "verstuurd", status, bonnen: stand.length, regels: stand.reduce((n, b) => n + b.regels.length, 0), gelezen_bonnen: bonnen.length, antwoord });
  } catch (e) {
    const m = String((e as Error)?.message ?? ""); console.log(`keuken-tussenweg: fout ${/^lightspeed_\d+$/.test(m) ? m : "onbekend"}`);
    return json({ resultaat: "lezen_mislukt", detail: /^lightspeed_\d+$/.test(m) ? m : undefined }, 500);
  }
});
