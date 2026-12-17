// Aanmaken en koppelen van afvaltaken tegen een verwisselbare opslag, zodat dit
// zonder database te simuleren is (verwerk.test.ts).
import {
  isClosed, LOCATIONS, plusDagen, sluitDatum, sluitNuAanmaken, sluitTaak, tussenTaak,
  type Loc, type Pickup, type TaakPayload,
} from './planning.ts';

export type Kolom = 'sluit_task_id' | 'tussen_task_id';

/** Elke methode gooit bij een fout; niets wordt stil overgeslagen. */
export interface Opslag {
  pickupsZonderTaak(loc: Loc, kolom: Kolom, van: string, tot: string): Promise<Pickup[]>;
  vindTaak(t: TaakPayload): Promise<string | null>;
  maakTaak(t: TaakPayload): Promise<string>;
  /** Koppelt alleen als de ophaling nog geen taak heeft; false = was al gekoppeld. */
  koppel(pickupId: string, kolom: Kolom, taskId: string): Promise<boolean>;
  archiveerTaak(taskId: string): Promise<void>;
}

export interface Fout { location: Loc; stap: string; pickup?: string; fout: string }

async function taakVoorPickup(db: Opslag, p: Pickup, kolom: Kolom, taak: TaakPayload) {
  // Bestaat exact deze taak al (eerdere run die niet kon koppelen)? Dan die koppelen.
  const bestaand = await db.vindTaak(taak);
  const id = bestaand ?? await db.maakTaak(taak);
  const gekoppeld = await db.koppel(p.id, kolom, id);
  if (!gekoppeld && !bestaand) await db.archiveerTaak(id); // gelijktijdige run was eerder
  return { id, nieuw: !bestaand && gekoppeld, gekoppeld };
}

export async function genereer(db: Opslag, today: string) {
  const fouten: Fout[] = [];
  const locations: Record<string, Record<string, unknown>> = {};
  const melding = (e: unknown) => (e instanceof Error ? e.message : String(e));

  for (const loc of LOCATIONS) {
    const res: Record<string, unknown> = {};
    const sluit: { pickup: string; due: string; id: string; nieuw: boolean }[] = [];
    const zonderSluit: string[] = [];

    // a) Sluit-taak: container aan de weg
    try {
      const pickups = await db.pickupsZonderTaak(loc, 'sluit_task_id', today, plusDagen(today, 7));
      for (const p of pickups) {
        try {
          const due = sluitDatum(loc, p.pickup_date);
          if (!due) { zonderSluit.push(p.pickup_date); continue; }
          if (!sluitNuAanmaken(loc, due, today)) continue;
          const r = await taakVoorPickup(db, p, 'sluit_task_id', sluitTaak(loc, p, due));
          if (r.gekoppeld) sluit.push({ pickup: p.pickup_date, due, id: r.id, nieuw: r.nieuw });
        } catch (e) {
          fouten.push({ location: loc, stap: 'sluit', pickup: p.pickup_date, fout: melding(e) });
        }
      }
    } catch (e) {
      fouten.push({ location: loc, stap: 'sluit_lezen', fout: melding(e) });
    }
    res.sluit_inserted = sluit;
    if (zonderSluit.length) res.sluit_niet_gepland = zonderSluit;

    // b) Tussen-taak: lege container ophalen — alleen Midsland (West heeft geen tussenlijst)
    const tussen: string[] = [];
    if (loc !== 'Midsland') {
      res.tussen_skipped = `${loc} heeft geen tussenlijst`;
    } else if (isClosed(loc, today)) {
      res.tussen_skipped = `${loc} gesloten op ${today}`;
    } else {
      try {
        const pickups = await db.pickupsZonderTaak(loc, 'tussen_task_id', today, today);
        for (const p of pickups) {
          try {
            // Geen container buiten gezet (na een sluitingsperiode) = niets op te halen.
            if (!sluitDatum(loc, p.pickup_date)) continue;
            const r = await taakVoorPickup(db, p, 'tussen_task_id', tussenTaak(p, today));
            if (r.gekoppeld) tussen.push(r.id);
          } catch (e) {
            fouten.push({ location: loc, stap: 'tussen', pickup: p.pickup_date, fout: melding(e) });
          }
        }
      } catch (e) {
        fouten.push({ location: loc, stap: 'tussen_lezen', fout: melding(e) });
      }
    }
    res.tussen_inserted = tussen;
    locations[loc] = res;
  }
  return { locations, fouten };
}
