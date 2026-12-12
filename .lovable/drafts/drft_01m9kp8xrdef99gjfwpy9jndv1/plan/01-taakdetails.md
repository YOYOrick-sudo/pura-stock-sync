# MEP-taakdetails — dezelfde release

**Scope: UI en lokale formulierlogica**, voor bestaande MEP-taakdetails op **West én Midsland**. Op West verandert uitsluitend dit onderdeel. De eerdere kasblokkade, drie keukenlijsten, aparte overdracht en veilige vertaling blijven behouden. Geen publicatie, geen wijziging voor de naam Devi.

## Wat het team krijgt
Een kok tikt tijdens de dienst op een taak op iPad of telefoon en ziet eerst een rustig leesbaar detail: wat, wanneer, wie en de handeling. Datum, bestaande tijd, prioriteit, notitie en hoeveelheid/eenheid krijgen duidelijke labels. Een ontbrekende waarde blijft herkenbaar, zonder gegevens te verzinnen.

- Bij openen krijgt de statische taak-kop focus, niet een tekstveld. Het toetsenbord blijft daardoor dicht.
- **Bewerken** opent de bestaande bronvelden. Alleen een bewuste tik op een invoerveld geeft tekstfocus.
- **Annuleren**, kruisje, buiten het venster tikken en Escape slaan niets op. Alleen **Opslaan** bewaart wijzigingen.
- Afronden blijft bereikbaar via de bestaande afrondflow; hoeveelheden, labels en printergedrag veranderen niet.
- Midsland blijft vertaalde tekst met het origineel aanbieden; bewerken gebruikt altijd de bron. West behoudt zijn bestaande taal- en locatiegedrag.

**Praktijkafspraak:** wijzigingen voortaan bewust met Opslaan bevestigen; sluiten bewaart geen half ingevoerde tekst. Bij een fout blijft de bron beschikbaar en blijft het formulier open met de bestaande foutmelding.

**Concrete risico's:** de huidige detaildialoog slaat bij sluiten automatisch op. Dat vervalt om onbedoelde taakwijzigingen te voorkomen. We controleren daarom expliciet Escape, buitenklik en annuleren. De afrondactie moet exact de bestaande flow gebruiken, zodat geen dubbele afronding of printopdracht ontstaat. Geen nieuwe historie, automatische opruiming of veranderingen aan dagelijkse planning.
