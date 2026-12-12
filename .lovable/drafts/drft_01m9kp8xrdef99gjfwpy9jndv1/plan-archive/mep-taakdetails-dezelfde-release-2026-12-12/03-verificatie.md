## Technische uitvoering
- Alleen de MEP-detailpresentatie krijgt een lokale `onOpenAutoFocus` met focus op `DialogTitle` (`tabIndex=-1`). Radix focus-trap, Escape en normale focusterugkeer blijven intact; geen globale dialoogwijziging.
- `MepTaakBewerken` krijgt lees-/bewerkmodus en expliciete sluitlogica. Bestaande mutatiepayload en bronwaarden blijven leidend.
- De werkelijke dagroute `/kitchen/mep?datum=…` en bestaande andere detail-ingangen worden gevolgd. Het weekoverzicht leidt nu naar de dagroute; Planning/Per persoon hebben een aparte gegevensstroom, die niet stilzwijgend wordt omgebouwd.
- Eventuele afrondknop wordt aangesloten op de bestaande callback, niet op een nieuwe mutatie of printerroute.
- Geen nieuwe bibliotheken, gegevensstructuur, rechten of AI-functiewijzigingen voor dit onderdeel.

## Verificatie vóór oplevering
Met eigen voorbeeldgegevens uitsluitend in deze draft en een ingelogde testsessie:

| Locatie / taal | Werkelijke flow | Controle |
|---|---|---|
| West / bestaande taal | Taakrij → detail, week → dag → detail | Geen tekstfocus bij openen; alle bestaande waarden en opties bereikbaar |
| Midsland / NL, EN, ES | Taakrij → detail → Bewerken | Vertaalde leesweergave waar toegestaan; bron in editor |
| Beide | Tik tekstveld → wijzigen → Annuleren | Geen write; opnieuw openen toont oorspronkelijke waarde |
| Beide | Wijzigen → Opslaan → opnieuw openen | Exacte bronwijziging zichtbaar, overige velden behouden |
| Beide | Tab/Shift+Tab, Escape, kruisje en buitenklik | Focus blijft binnen; sluiten schrijft niets; focus terug naar taakrij |
| Beide | iPad staand/liggend en mobiel | Geen afsnijding/overlap; scrollbare inhoud en bereikbare acties |

Gerichte tests voor de sluit-/bewerkregels en bestaande release-regressies uitvoeren. Eerdere browserproeven die direct invoervelden verwachten bij openen aanpassen aan de nieuwe leesmodus. Controle op nul onbedoelde printjobs, kasverzoeken bij keukenblokkade en geen West-AI-verzoeken.

**Bewijsgrens:** Chromium kan controleren dat geen invoerveld focus krijgt en tikken bewust focus geven; het fysieke iPad/Safari-toetsenbord kan hier niet rechtstreeks worden geobserveerd. Dit onderscheid wordt in het releaseverslag vermeld.

**Nog open uit de vorige berichten:** de checklist-PDF ontbreekt, dus 32/33/41/41, 27 subtaken en 9 sterren zijn niet te verifiëren. Productie-edge-uitrol en bevestigd productieversienummer wachten op afzonderlijk akkoord; de exacte uitrolactie blijft in het releaseverslag staan. Niets wordt gepubliceerd.
