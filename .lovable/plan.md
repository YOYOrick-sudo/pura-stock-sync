# Nachtmodus herstellen + printer Midsland zonder Pi

## 1. Nachtmodus wisselt niet vanzelf (bouwen)

Oorzaak (gevonden in de code): de app controleert elke minuut de tijd, maar die controle zet een waarde die al "auto" is opnieuw op "auto". React ziet dan geen verandering en tekent het scherm niet opnieuw. Daardoor blijft het licht/donker staan zoals het was bij het openen van de app. Een tablet die de hele dag open staat, wisselt om 21:00 en 07:00 dus niet.

Oplossing:
- Elke minuut echt opnieuw kijken of het tussen 21:00 en 07:00 is, en alleen dan het thema wisselen.
- Ook direct controleren wanneer de tablet uit slaapstand komt of de app weer in beeld komt.
- Tijd in Amsterdamse tijd, zodat een verkeerd ingestelde tablet geen verschil maakt.
- Handmatig Licht of Donker gekozen blijft zoals het is; alleen "Automatisch" wisselt.
- Kleine test voor de grenzen 20:59 / 21:00 / 06:59 / 07:00.

In de praktijk: geen gewoonte die verandert. Risico laag, alleen de weergave.

## 2. Printer in Midsland zonder Pi (alleen uitzoeken, nog niet bouwen)

Hoe het nu werkt: de app zet een label in een wachtrij in de cloud. De Pi in West haalt die op en stuurt hem naar de printer. Dat moet zo, want de cloud kan een printer op het wifi van de zaak niet zelf bereiken, en een iPad-browser kan niet rechtstreeks naar een labelprinter sturen.

Printer: Zebra ZD411d, via netwerkkabel. Dit model ondersteunt Zebra Link-OS, waarmee de printer zelf een verbinding naar een server op internet opzet (Web Sockets / "cloud connect"). Dan is geen Pi nodig.

Voorstel, in twee stappen:

Stap 2a (proef, geen echte labels): een kleine verbindingsfunctie in de backend die de printer laat aanmelden met een eigen geheime sleutel, en laat zien of de printer "online" is. In de printerinstellingen (via de webpagina van de printer of de Zebra Printer Setup-app) vul je eenmalig het adres in. We testen alleen of de verbinding blijft staan.

Stap 2b (pas na geslaagde proef en jouw akkoord): Midsland-labels gaan via die verbinding naar de printer. West blijft exact via de Pi werken.

Onzekerheid: onze backend houdt open verbindingen maar een beperkte tijd vast. De printer maakt zelf opnieuw verbinding, maar of dat stabiel genoeg is tijdens een drukke dienst, blijkt pas uit de proef. Lukt het niet, dan zijn de alternatieven: een pc in de Foodbar met Zebra Browser Print (werkt alleen als die aan staat), of toch een tweede Pi zoals in West.

Wat als hij offline is: labels blijven in de wachtrij staan en worden geprint zodra hij terug is; de app laat zien dat de printer niet bereikbaar is.

Belangrijk risico om eerst te regelen: de wachtrij geeft nu labels uit zonder op vestiging te letten. Komt er in Midsland een tweede afnemer bij, dan kan de Pi in West Midsland-labels printen (of andersom). Vóór elke Midsland-printer moet de wachtrij per vestiging uitgeven. Bestaande printflow West blijft daarbij exact gelijk.

Nodig van jou bij de proef: even bij de printer staan om het adres in te stellen (ik geef de stappen).

## Technische details
- ThemeContext: vervang `setModeState('auto')` door een `nacht` state die via interval + `visibilitychange` wordt bijgewerkt met Europe/Amsterdam uur; pure helper `isNachtUur(datum)` met test.
- Print: `claim_next_print_job()` filtert niet op `vestiging`; print-bridge stuurt vestiging alleen mee bij statusupdates. Vervolgstap (na keuze route): claim met optionele vestiging-parameter, standaard West-gedrag ongewijzigd. Geen printflow-wijziging in deze stap.
- Printer: ZD411d Link-OS weblink-verbinding naar nieuwe edge function `zebra-weblink` (websocket), auth via eigen secret; persistentie/time-out van edge-websockets eerst bewijzen in 2a.
