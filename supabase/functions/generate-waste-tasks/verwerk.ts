// Aanmaken en koppelen van afvaltaken tegen een verwisselbare opslag, zodat dit
// zonder database te simuleren is (verwerk.test.ts).
import {
  containerSleutel, LOCATIONS, plusDagen, sluitDatum, sluitNuAanmaken, sluitTaak, terugDatum, terugTaak,
  type Loc, type Pickup, type TaakPayload,
} from './planning.ts';

export type Kolom = 'sluit_task_id' | 'tussen_task_id';

/** Elke methode gooit bij een fout; niets wordt stil overgeslagen. */
export interface Opslag {
  pickupsZonderTaak(loc: Loc, kolom: Kolom, van: string, tot: string): Promise<Pickup[]>;
  /** Alle ophalingen in de periode, ook al gekoppelde. */
  pickups(loc: Loc, van: string, tot: string): Promise<(Pickup & { tussen_task_id: string | null })[]>;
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

    // a) Container aan de weg (sluit_task_id): West sluitlijst, Midsland onderaan de tussenlijst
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

    // b) Lege container terughalen — alleen Midsland, op de openlijst van de eerste open dag
    //    vanaf de ophaaldag. Alleen op die dag zelf: geen inhaalacties.
    const tussen: string[] = [];
    if (loc !== 'Midsland') {
      res.tussen_skipped = `${loc} heeft geen tussenlijst`;
    } else {
      try {
        const vandaag = (await db.pickups(loc, plusDagen(today, -3), today))
          .filter((p) => terugDatum(p.pickup_date) === today);
        // Eén taak per container: de laatste lediging telt, zodat niemand hem terughaalt
        // terwijl dezelfde container vandaag nog geleegd wordt.
        const laatste = new Map<string, Pickup>();
        for (const p of vandaag) {
          const k = containerSleutel(p);
          if (!laatste.has(k) || laatste.get(k)!.pickup_date < p.pickup_date) laatste.set(k, p);
        }
        for (const p of vandaag) {
          if (p.tussen_task_id) continue;
          try {
            const r = await taakVoorPickup(db, p, 'tussen_task_id', terugTaak(laatste.get(containerSleutel(p))!, today));
            if (r.gekoppeld && !tussen.includes(r.id)) tussen.push(r.id);
          } catch (e) {
            fouten.push({ location: loc, stap: 'terug', pickup: p.pickup_date, fout: melding(e) });
          }
        }
      } catch (e) {
        fouten.push({ location: loc, stap: 'terug_lezen', fout: melding(e) });
      }
    }
    res.tussen_inserted = tussen;
    locations[loc] = res;
  }
  return { locations, fouten };
}
