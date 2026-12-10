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

Zonder Pi zijn er drie routes:

A. Printer haalt zelf labels op (beste, als de printer het kan). Nieuwere Zebra-printers kunnen via "Link-OS / cloud connect" zelf verbinding maken met een server. Dan is er geen extra apparaat nodig. Of dit werkt hangt af van het exacte model.

B. Een computer of tablet die al in de Foodbar staat doet het werk van de Pi (bijvoorbeeld een kassa-pc of oude laptop met Zebra Browser Print). Werkt alleen zolang dat apparaat aan staat.

C. Toch een klein apparaatje (tweede Pi of mini-pc) met dezelfde software als West. Meest bewezen, maar dat wilde je juist niet.

Belangrijk risico om eerst te regelen: de wachtrij geeft nu labels uit zonder op vestiging te letten. Komt er in Midsland een tweede afnemer bij, dan kan de Pi in West Midsland-labels printen (of andersom). Vóór elke Midsland-printer moet de wachtrij per vestiging uitgeven. Bestaande printflow West blijft daarbij exact gelijk.

Nodig van jou om route te kiezen: het merk en type van de printer (sticker onderop) en of hij op wifi of netwerkkabel zit.

## Technische details
- ThemeContext: vervang `setModeState('auto')` door een `nacht` state die via interval + `visibilitychange` wordt bijgewerkt met Europe/Amsterdam uur; pure helper `isNachtUur(datum)` met test.
- Print: `claim_next_print_job()` filtert niet op `vestiging`; print-bridge stuurt vestiging alleen mee bij statusupdates. Vervolgstap (na keuze route): claim met optionele vestiging-parameter, standaard West-gedrag ongewijzigd. Geen printflow-wijziging in deze stap.
