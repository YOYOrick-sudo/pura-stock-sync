# Aparte takenlijst voor de keuken-iPad

## Wat er nu is
- West heeft al twee lijsten (Bediening en Keuken) plus "Samen"-taken. Elke iPad onthoudt een standaardtab, maar iedereen kan nog naar de andere tab wisselen.
- Midsland heeft maar één lijst (bediening). Er is geen keukenlijst.

## Wat er verandert
1. **Instelling per iPad: "Dit is de keuken" / "Dit is de bediening"**
   - Een manager zet dit één keer op de iPad. Het account blijft hetzelfde.
   - Teamleden zien de keuze niet; alleen manager/eigenaar kan hem wijzigen.
   - Nieuwe of onbekende iPad: standaard bediening (zoals nu).
2. **Keuken-iPad ziet alleen keukentaken**, bediening-iPad alleen bedieningstaken. De wisseltab tussen Bediening en Keuken verdwijnt. In West blijven de "Samen"-taken op beide zichtbaar.
3. **Midsland krijgt een eigen keukenlijst** met dezelfde open/sluit-indeling, templates en dagelijkse aanmaak als nu. Begint leeg; de manager vult de keukentaken in via Taken beheren.
4. **Beheer** (Taken beheren / templates) blijft voor managers beide lijsten tonen, zodat alles op één plek te onderhouden is.
5. **Menu**: op de keuken-iPad heet het item "Taken keuken", op de bediening "Taken bediening".

## In de praktijk
- Wie: keukenteam op de keuken-iPad, staand, tijdens open en sluit.
- Gewoonte die mee moet: elke keuken-iPad één keer instellen. Vergeten = iPad toont de bedieningslijst (veilig, niets gaat verloren).
- Wordt de browsergeschiedenis van een iPad gewist, dan valt die terug op bediening en moet opnieuw ingesteld worden.
- Bestaande taken, afvinkstatus, historie, de dagelijkse reset en de afvaltaken blijven ongewijzigd.

## Risico's
- Afvaltaken en automatische taken landen nu in de bedieningslijst; die blijven daar. Moeten sommige naar de keuken, dan apart afspreken.
- Een keuken-iPad die per ongeluk op bediening staat ziet de keukentaken niet; de instelling staat daarom duidelijk in het takenscherm (alleen voor managers).

## Technisch
- Hergebruik bestaande `foh_device_mode_west` → algemeen `foh_device_mode` (per locatie, met migratie van de oude sleutel).
- `activeDepartment`: West = apparaatmodus (tab weg); Midsland = `voorkant` bij bediening, `keuken` bij keuken. Bestaande Midsland-rijen houden `voorkant`/NULL.
- Dagelijkse generatie (edge function) en templates werken al per `department`; nagaan dat Midsland-`keuken`-templates meegenomen worden, anders die ene filter aanpassen.
- Categorieën Midsland keuken via bestaande `foh_category_order` per department.
- Geen nieuwe tabellen; geen RLS-wijziging (zelfde account).
- Test: pure functie apparaatmodus → zichtbare afdelingen per locatie.
