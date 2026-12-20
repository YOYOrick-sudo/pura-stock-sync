import { assertEquals } from "jsr:@std/assert@1";
import { bouwBon, bouwStand, type Context, DOEL_TOEGESTAAN, standDagen, zending } from "./logica.ts";

const nu = Date.parse("2026-12-20T17:00:00Z");
const c: Context = {
  nu, tafels: new Map([["7", "Tafel 7"]]),
  product: new Map([["10", [{ id: 9, naam: "Deals" }, { id: 1, naam: "Bowls" }]], ["20", [{ id: 2, naam: "Bier" }]], ["30", [{ id: 3, naam: "Sauzen" }]]]),
  keuken: new Set([1]),
};
const bon = (o: Record<string, unknown> = {}) => ({
  id: 500, parentId: 0, tableId: 7, status: "INPROGRESS", type: "restaurant", numberOfCustomers: 2,
  creationDate: "2026-12-20T16:30:00.000Z", modificationDate: "2026-12-20T16:50:00.000Z", total: 31.5, customerId: 9, userId: 4,
  items: [
    { id: 1, prodId: 10, productName: "Hula bowl", amount: 1, course: 0, sentDate: "2026-12-20T16:31:00.000Z", totalPrice: 14, info: "geen noten", modifierValues: [{ name: "Extra avocado", price: 2 }] },
    { id: 2, prodId: 20, productName: "Bier", amount: 2, course: 0, sentDate: "2026-12-20T16:31:00.000Z" },
    { id: 3, prodId: 0, productName: "Open keuken", amount: 1, course: 2, sentDate: "1970-01-01T00:00:00.000Z", creationDate: "2026-12-20T16:32:00.000Z" },
    { id: 4, parentId: 1, prodId: 30, productName: "Sriracha", amount: 1 },
    { id: 5, parentId: 2, prodId: 30, productName: "Citroen", amount: 1 },
  ], ...o,
});

Deno.test("fase 1 kent alleen de Proefzaak als doel", () => {
  assertEquals(DOEL_TOEGESTAAN, ["900000001"]);
});

Deno.test("alleen eten komt mee, drank en zijn onderregel niet; gang 0 blijft", () => {
  const b = bouwBon(bon(), c)!;
  assertEquals(b.regels.map((r) => r.naam), ["Hula bowl", "Open keuken", "Sriracha"]);
  assertEquals(b.regels[0].gang, 0);
  assertEquals(b.regels[0].groep, { id: "1", naam: "Bowls" });
  assertEquals(b.regels[2].moeder_regel_id, "1");
});

Deno.test("vrije aanslag: prodId 0 wordt product_id null", () => {
  const r = bouwBon(bon(), c)!.regels[1];
  assertEquals([r.product_id, r.groep, r.gang, r.verstuurd_op], [null, null, 2, "2026-12-20T16:32:00.000Z"]);
});

Deno.test("getypte opmerking gaat mee als vrije toevoeging, vaste als vast", () => {
  assertEquals(bouwBon(bon(), c)!.regels[0].toevoegingen, [{ naam: "Extra avocado", aantal: 1, vrij: false }, { naam: "geen noten", aantal: 1, vrij: true }]);
});

Deno.test("een losse cijfercode in info is geen opmerking", () => {
  const b = bouwBon(bon({ items: [{ id: 1, prodId: 10, productName: "Hula bowl", amount: 1, info: "12" }] }), c)!;
  assertEquals(b.regels[0].toevoegingen, []);
});

Deno.test("geen bedragen, klant of medewerker in de bon", () => {
  const s = JSON.stringify(bouwBon(bon(), c));
  for (const verboden of ["total", "price", "customer", "userId", "31.5", "vat"]) assertEquals(s.includes(verboden), false, verboden);
  assertEquals(Object.keys(bouwBon(bon(), c)!).sort(), ["bestelwijze", "bonnummer", "gasten", "geopend_op", "gewenst_op", "gewijzigd_op", "id", "moeder_id", "regels", "soort", "status", "tafel_id", "tafel_naam"]);
});

Deno.test("tafelnaam uit de cache, deelbon met moeder, bezorgbon met nummer en gewenste tijd", () => {
  assertEquals(bouwBon(bon(), c)!.tafel_naam, "Tafel 7");
  const d = bouwBon(bon({ parentId: 400, tableId: 99, type: "delivery", status: "ACCEPTED", sequenceNumber: 812, deliveryDate: "2026-12-20T19:00:00.000Z" }), c)!;
  assertEquals([d.soort, d.moeder_id, d.tafel_naam, d.bestelwijze, d.bonnummer, d.gewenst_op, d.status], ["deelbon", "400", null, "bezorgen", "812", "2026-12-20T19:00:00.000Z", "open"]);
});

Deno.test("tijden nooit in de toekomst, behalve de gewenste tijd", () => {
  const b = bouwBon(bon({ modificationDate: "2026-12-20T18:30:00.000Z" }), c)!;
  assertEquals(b.gewijzigd_op, new Date(nu).toISOString());
});

Deno.test("stand: open bonnen en afgerekend van het laatste uur; ouder, gecrediteerd en zonder keukenregel niet", () => {
  const s = bouwStand([
    bon(), bon({ id: 501, status: "PAID", modificationDate: "2026-12-20T16:40:00.000Z" }),
    bon({ id: 502, status: "DONE", modificationDate: "2026-12-20T15:30:00.000Z" }),
    bon({ id: 503, type: "void" }), bon({ id: 504, status: "CANCELED" }),
    bon({ id: 505, items: [{ id: 9, prodId: 20, productName: "Bier", amount: 1 }] }),
  ], c);
  assertEquals(s.map((b) => [b.id, b.status]), [["500", "open"], ["501", "afgerekend"]]);
});

Deno.test("zending heeft de vaste vorm en een lege stand mag", () => {
  assertEquals(zending("900000001", "stand", [], nu), { versie: 1, vestiging: "900000001", verstuurd_op: "2026-12-20T17:00:00.000Z", soort: "stand", bonnen: [] });
});

Deno.test("vóór het kanteluur telt ook gisteren mee", () => {
  assertEquals(standDagen(new Date("2026-12-20T17:00:00Z"), 6), ["2026-12-20"]);
  assertEquals(standDagen(new Date("2026-12-20T02:00:00Z"), 6), ["2026-12-19", "2026-12-20"]);
});
