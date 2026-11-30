import { assertEquals } from "jsr:@std/assert@1";
import { bouwProducten, bouwUren, kiesDagen } from "./logica.ts";
Deno.test("vandaag en gisteren, plus open dagen max 3 terug", () => {
  assertEquals(kiesDagen("2026-11-16", []).nu, ["2026-11-16", "2026-11-15"]);
  assertEquals(kiesDagen("2026-11-16", ["2026-11-12", "2026-11-14", "2026-11-17"]).nu, ["2026-11-16", "2026-11-15", "2026-11-14"]);
});
Deno.test("uren uniek, bedragen als getal", () => {
  assertEquals(bouwUren([{ uur: 9, omzet_incl: "412.5", omzet_excl: "378.44", aantal_bonnen: 31 }]), [{ uur: 9, omzet_incl: 412.5, omzet_excl: 378.44, bonnen: 31 }]);
});
Deno.test("producten samengevoegd per id, negatief mag", () => {
  const p = bouwProducten([
    { lightspeed_product_id: "1", productnaam: "Flat white", aantal: 2, omzet_incl: 9, omzet_excl: 8 },
    { lightspeed_product_id: "1", productnaam: "Flat white", aantal: -1, omzet_incl: -4.5, omzet_excl: -4 },
  ]);
  assertEquals(p, [{ product_id: "1", naam: "Flat white", aantal: 1, omzet_incl: 4.5, omzet_excl: 4 }]);
});
import { bouwUitBonnen, huidigeWerkdag } from "./logica.ts";
Deno.test("werkdag via modificationDate en kanteluur; 01:30 in uur 1 van vorige werkdag", () => {
  const bon = { modificationDate: "2026-11-29T00:30:00Z", total: 10, totalWithoutTax: 9, items: [{ prodId: 5, productName: "X", amount: 1, totalPrice: 10, totalPriceWithoutVat: 9 }] };
  const [d] = bouwUitBonnen([bon], 6, ["2026-11-28"]);
  assertEquals(d.uren, [{ uur: 1, omzet_incl: 10, omzet_excl: 9, bonnen: 1 }]);
  assertEquals(d.producten, [{ product_id: "5", naam: "X", aantal: 1, omzet_incl: 10, omzet_excl: 9 }]);
  assertEquals(huidigeWerkdag(new Date("2026-11-30T04:30:00Z"), 6), "2026-11-29");
  assertEquals(huidigeWerkdag(new Date("2026-11-30T04:30:00Z"), 4), "2026-11-30");
});
Deno.test("terugzetdag: twee 02:00-uren opgeteld", () => {
  const b = (t: string) => ({ modificationDate: t, total: 1, totalWithoutTax: 1, items: [] });
  const [d] = bouwUitBonnen([b("2026-10-25T00:30:00Z"), b("2026-10-25T01:30:00Z")], 4, ["2026-10-24"]);
  assertEquals(d.uren, [{ uur: 2, omzet_incl: 2, omzet_excl: 2, bonnen: 2 }]);
});
Deno.test("nooit ouder dan vandaag-3", () => {
  assertEquals(kiesDagen("2026-11-30", ["2026-11-26", "2026-11-27"], "2026-11-29").nu, ["2026-11-29", "2026-11-28", "2026-11-27"]);
});
