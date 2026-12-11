# GN-bakken als vaste eenheid

## Wat je straks ziet
- Waar je een eenheid kiest, staan de GN-maten als vaste knoppen: GN 1/1, GN 1/2, GN 1/3, GN 1/4, GN 1/6 en GN 1/9. Dat geldt voor een nieuwe MEP-taak, het bewerken van een taak, het afronden en Voorraadketen (artikelen en methodes).
- Halve bakken: naast het aantal komt een knop "½". Zo wordt "halve GN 1/4" voortaan 0,5 × GN 1/4. Het aantal kan dan in halven omhoog en omlaag.
- Op de MEP-lijst staat het overal gelijk, bijvoorbeeld "2 × GN 1/3" of "½ GN 1/4".

## Wat gelijk blijft
- Bestaande taken en batches met "bak", "bakje" of "halve GN 1/4" blijven zichtbaar zoals ze zijn. Er wordt niets omgezet.
- De berekening van voorraad, bestellen en stickers verandert niet. Een GN-bak telt als een bak, niet als liters.
- Het vrije typen van een eenheid blijft mogelijk voor uitzonderingen.

## In de praktijk
- Het team tikt een maat aan in plaats van te typen. Zo wordt het overal hetzelfde woord, ook tussen West en Midsland.
- Risico: een halve bak bij afronden. Ik controleer of afronden en de aanvragen tussen West en Midsland 0,5 goed opslaan en laten zien.

## Technisch
- De GN-maten als rijen in de eenhedenlijst (soort stuk, basis bak) met een volgorde. Er komt geen nieuwe tabel.
- MEP_EENHEDEN uitbreiden met de GN-codes; in MepTaakBewerken komen keuzeknoppen vóór het vrije veld.
- Aantallen in MEP: de ondergrens van 1 wordt 0,5, met stappen van 0,5 bij GN-eenheden. Controleren dat de kolom getallen met decimalen opslaat.
- Een test voor het tonen ("½ GN 1/4") en voor de stappen in halven.
