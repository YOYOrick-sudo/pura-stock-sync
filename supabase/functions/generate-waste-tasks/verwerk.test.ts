import { describe, expect, it } from 'vitest';
import { genereer, type Kolom, type Opslag } from './verwerk.ts';
import type { Loc, TaakPayload } from './planning.ts';

type Rij = { id: string; location: Loc; pickup_date: string; source: string; fraction: string; sluit_task_id: string | null; tussen_task_id: string | null };
type Taak = TaakPayload & { id: string; archived: boolean };

const rij = (location: Loc, pickup_date: string, source = 'tst', fraction = 'restafval'): Rij =>
  ({ id: `${location}-${pickup_date}-${source}-${fraction}`, location, pickup_date, source, fraction, sluit_task_id: null, tussen_task_id: null });

/** Nagespeelde database met dezelfde eis als productie: department mag niet leeg zijn. */
function nep(pickups: Rij[], opties: { koppelFaalt?: number; leesFout?: boolean; rivaal?: boolean } = {}) {
  const taken: Taak[] = [];
  let koppelFaalt = opties.koppelFaalt ?? 0;
  const db: Opslag = {
    async pickupsZonderTaak(loc, kolom, van, tot) {
      if (opties.leesFout) throw new Error('verbinding weg');
      return pickups.filter((p) => p.location === loc && p[kolom] === null && p.pickup_date >= van && p.pickup_date <= tot);
    },
    async vindTaak(t) {
      return taken.find((x) => x.location === t.location && x.due_date === t.due_date && x.phase === t.phase && x.title === t.title && x.description === t.description)?.id ?? null;
    },
    async maakTaak(t) {
      if (!t.department) throw new Error('null value in column "department" violates not-null constraint');
      const id = `taak-${taken.length + 1}`;
      taken.push({ ...t, id, archived: false });
      return id;
    },
    async koppel(pickupId, kolom: Kolom, taskId) {
      if (koppelFaalt-- > 0) throw new Error('koppelen mislukt');
      const p = pickups.find((x) => x.id === pickupId)!;
      if (opties.rivaal && p[kolom] === null) p[kolom] = 'taak-van-andere-run';
      if (p[kolom] !== null) return false;
      p[kolom] = taskId;
      return true;
    },
    async archiveerTaak(id) { taken.find((t) => t.id === id)!.archived = true; },
  };
  return { db, taken, pickups };
}

describe('genereer: Midsland', () => {
  it('17 dec: sluit-taak voor TST-restafval van 18 dec, afdeling voorkant, gekoppeld', async () => {
    const s = nep([rij('Midsland', '2026-12-18')]);
    const r = await genereer(s.db, '2026-12-17');
    expect(r.fouten).toEqual([]);
    expect(s.taken).toHaveLength(1);
    expect(s.taken[0]).toMatchObject({ phase: 'sluit', department: 'voorkant', due_date: '2026-12-17', location: 'Midsland' });
    expect(s.pickups[0].sluit_task_id).toBe('taak-1');
  });

  it('maakt niets dubbel bij herhalen en slaat al gekoppelde ophalingen over', async () => {
    const al = { ...rij('Midsland', '2026-12-18'), sluit_task_id: 'bestaand' };
    const s = nep([al, rij('Midsland', '2026-12-18', 'tst', 'papier')]);
    for (let i = 0; i < 3; i++) await genereer(s.db, '2026-12-17');
    expect(s.taken).toHaveLength(1);
    expect(s.pickups[0].sluit_task_id).toBe('bestaand');
  });

  it('meldt een mislukte koppeling en hergebruikt daarna dezelfde taak', async () => {
    const s = nep([rij('Midsland', '2026-12-18')], { koppelFaalt: 1 });
    const r1 = await genereer(s.db, '2026-12-17');
    expect(r1.fouten).toHaveLength(1);
    expect(r1.fouten[0]).toMatchObject({ location: 'Midsland', stap: 'sluit', pickup: '2026-12-18' });
    const r2 = await genereer(s.db, '2026-12-17');
    expect(r2.fouten).toEqual([]);
    expect(s.taken).toHaveLength(1);
    expect(s.pickups[0].sluit_task_id).toBe('taak-1');
  });

  it('ruimt de eigen taak op als een gelijktijdige run eerder koppelde', async () => {
    const s = nep([rij('Midsland', '2026-12-18')], { rivaal: true });
    await genereer(s.db, '2026-12-17');
    expect(s.taken.filter((t) => !t.archived)).toHaveLength(0);
    expect(s.pickups[0].sluit_task_id).toBe('taak-van-andere-run');
  });

  it('meldt een leesfout per vestiging en stap', async () => {
    const r = await genereer(nep([], { leesFout: true }).db, '2026-12-17');
    expect(r.fouten.map((f) => `${f.location}:${f.stap}`)).toEqual(['Midsland:sluit_lezen', 'Midsland:tussen_lezen', 'West:sluit_lezen']);
  });

  it('twee ophalingen met dezelfde zet-dag krijgen elk hun eigen taak', async () => {
    const s = nep([rij('Midsland', '2027-01-05', 'tst', 'glas'), rij('Midsland', '2027-01-05', 'gemeente', 'gft'), rij('Midsland', '2027-01-06', 'gemeente', 'papier')]);
    await genereer(s.db, '2027-01-03');
    expect(s.taken).toHaveLength(3);
    expect(new Set(s.pickups.map((p) => p.sluit_task_id)).size).toBe(3);
  });

  it('haalt niets in: een gemiste zet-dag levert later geen taak op', async () => {
    const s = nep([rij('Midsland', '2026-12-18'), rij('Midsland', '2026-12-22', 'tst', 'glas')]);
    await genereer(s.db, '2026-12-18');
    expect(s.taken.filter((t) => t.phase === 'sluit')).toHaveLength(0);
  });

  it('kerst: sluit voor 30 dec op di 29 dec, niet op zo 27 dec', async () => {
    const maak = () => nep([rij('Midsland', '2026-12-30'), rij('Midsland', '2026-12-31', 'gemeente'), rij('Midsland', '2026-12-31', 'tst', 'papier')]);
    const zo = maak(); await genereer(zo.db, '2026-12-27');
    expect(zo.taken).toHaveLength(0);
    const ma = maak(); await genereer(ma.db, '2026-12-28');
    expect(ma.taken).toHaveLength(0);
    const di = maak(); await genereer(di.db, '2026-12-29');
    expect(di.taken.map((t) => `${t.phase} ${t.due_date} ${t.description}`)).toEqual(['sluit 2026-12-29 Container wordt opgehaald op 2026-12-30']);
  });

  it('volledige loop 17 dec t/m 20 feb met het echte patroon: niets in de winterstop, geen opeenhoping', async () => {
    const pickups: Rij[] = [];
    for (let i = 0; i < 70; i++) {
      const d = new Date(Date.UTC(2026, 11, 17 + i));
      const s = d.toISOString().slice(0, 10);
      const dow = d.getUTCDay();
      if (dow === 5) pickups.push(rij('Midsland', s));
      if (dow === 4) pickups.push(rij('Midsland', s, 'tst', 'papier'));
      if (dow === 2) pickups.push(rij('Midsland', s, 'tst', 'glas'), rij('Midsland', s, 'gemeente', 'gft'));
      if (dow === 2) pickups.push(rij('West', s, 'gemeente', 'klein_tuinafval'));
    }
    const s = nep(pickups);
    const fouten = [];
    for (let i = 0; i < 70; i++) {
      const dag = new Date(Date.UTC(2026, 11, 17 + i)).toISOString().slice(0, 10);
      fouten.push(...(await genereer(s.db, dag)).fouten);
      fouten.push(...(await genereer(s.db, dag)).fouten); // herhaalde run op dezelfde dag
    }
    expect(fouten).toEqual([]);
    const mids = s.taken.filter((t) => t.location === 'Midsland');
    expect(mids.every((t) => t.department === 'voorkant')).toBe(true);
    expect(mids.filter((t) => t.due_date >= '2027-01-11' && t.due_date <= '2027-02-11')).toEqual([]);
    // Laatste open dag vóór de stop (zo 10 jan): alleen het gewone zondag-voor-dinsdag,
    // niets voor ophalingen later in de stop.
    expect(mids.filter((t) => t.due_date === '2027-01-10').map((t) => t.description)).toEqual(
      ['Container wordt opgehaald op 2027-01-12', 'Container wordt opgehaald op 2027-01-12']);
    expect(mids.filter((t) => t.phase === 'sluit' && t.description > 'Container wordt opgehaald op 2027-01-12' && t.description < 'Container wordt opgehaald op 2027-02-16')).toEqual([]);
    // Heropening vr 12 feb: geen sluit-achterstand en geen "lege container ophalen".
    expect(mids.filter((t) => t.due_date === '2027-02-12')).toEqual([]);
    const perDag = new Map<string, number>();
    for (const t of mids.filter((x) => x.phase === 'sluit')) perDag.set(t.due_date, (perDag.get(t.due_date) ?? 0) + 1);
    expect(Math.max(...perDag.values())).toBeLessThanOrEqual(2);
    // Elke taak precies één keer.
    expect(new Set(s.taken.map((t) => `${t.location}|${t.phase}|${t.due_date}|${t.title}|${t.description}`)).size).toBe(s.taken.length);
    // West: elke dinsdag-ophaling een taak op de maandag ervoor, afdeling samen.
    const west = s.taken.filter((t) => t.location === 'West');
    expect(west).toHaveLength(10);
    expect(west.every((t) => t.department === 'samen' && t.category === 'Extra Maandag' && t.phase === 'sluit' && new Date(t.due_date + 'T00:00:00Z').getUTCDay() === 1)).toBe(true);
  });

  it('tussen-taak op een open ophaaldag, één keer, afdeling voorkant', async () => {
    const s = nep([rij('Midsland', '2026-12-18')]);
    await genereer(s.db, '2026-12-18'); await genereer(s.db, '2026-12-18');
    expect(s.taken).toHaveLength(1);
    expect(s.taken[0]).toMatchObject({ phase: 'tussen', department: 'voorkant', due_date: '2026-12-18' });
  });
});
