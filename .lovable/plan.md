# Aparte overdracht voor keuken en bediening (Foodbar)

## Wat er nu is
- Eén overdracht per locatie op het dashboard ("Overdracht – Bijzonderheden"). Keuken en bediening op de Foodbar lezen en overschrijven dus dezelfde tekst.

## Wat er verandert
- Op de Foodbar volgt de overdracht dezelfde iPad-instelling als de takenlijst:
  - keuken-iPad: ziet en schrijft alleen de keukenoverdracht
  - bediening-iPad: ziet en schrijft alleen de bedieningsoverdracht
- Kop toont welke overdracht het is ("Overdracht keuken" / "Overdracht bediening").
- De huidige Foodbar-overdracht wordt de bedieningsoverdracht; de keukenoverdracht begint leeg.
- West blijft precies zoals nu (één overdracht).
- Live bijwerken tussen iPads blijft werken, nu per lijst.

## In de praktijk
- Geen nieuwe gewoonte: wie de keuken-iPad al heeft ingesteld, krijgt vanzelf de keukenoverdracht.
- Een niet-ingestelde iPad toont de bedieningsoverdracht. Keukenbijzonderheden die daar staan, ziet de keuken niet. Stel daarom elke keuken-iPad één keer in.
- Oude overdrachten blijven bewaard.

## Technisch
- Kolom `afdeling text NOT NULL DEFAULT 'bediening'` op `handover_memos` (bestaande rijen → bediening), check `in ('bediening','keuken')`. Bestaande RLS blijft.
- `HandoverCard`: Midsland filtert en schrijft met `afdeling = leesTakenApparaat()`; West altijd `bediening`. QueryKey en conceptopslag krijgen de afdeling erbij; realtime-filter op locatie blijft, refetch per afdeling.
- Test: kleine pure functie `overdrachtAfdeling(locatie, modus)`.
