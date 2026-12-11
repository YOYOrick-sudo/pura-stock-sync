# Foodbar-keuken – releasecontrole

Basis: gepubliceerde commit `2926b254ebe1c13b0784d258f27c8cadddcaf3a6` (11 december 2026, 23:05:37 UTC).

## Wijzigingen
- `keukenFases`: uitsluitend Midsland + Keuken krijgt open/tussen/sluit, inclusief automatische selectie en verborgen keuzeherstel; FohTasks, TakenAdmin en TakenBeheer gebruiken die regel. Geen taak-/templatewijzigingen.
- `foodbar-keuken-vertalen`: bestaande SDK, model `openai/gpt-6-astra`, native Responses-stream volledig geconsumeerd. Geen inference-timer, geen applicatie-retry. Auth via getUser, bestaande `heeft_vestiging`, bron-RLS; cliënt levert alleen bron-ID/kind/taal en vaste locatie/afdeling.
- `0084_foodbar_keuken_vertaling_cache`: server-only RLS-cache, service-role-only atomische claim, 30 nieuwe aanvragen per uur over deze feature, maximaal 2000 cache-items, 30 dagen retentie. Mislukt/onzeker is geen automatische replay; stale pending wordt als onzeker teruggegeven. Opruiming bij nieuwe claims, geen cron.
- Bronvelden en receptcontext worden alleen gelezen, minimaal tekstpakket (max 24.000 tekens/60 velden). Cache op inhoud, taal, locatie/afdeling, namen en promptversie. Getallen/eenheden/tijden/productnamen beschermd; structurele controle op aantallen, volgorde, opmaak en ontkenningen, plus modelbetekenischeck. Onzekere afkortingen tonen origineel en waarschuwing. Geen AI-allergiegarantie.
- Read-only weergave in MEP-dag, week en bestaande planning/per-persoon; receptinhoud opvraagbaar bij gekoppelde taak. Keukenoverdracht heeft vertaalde leesweergave en broneditor; autosave blijft bron opslaan. Afdelingswissel remount alleen de Midsland-overdracht. Bronvergelijking weigert achterhaalde resultaten.
- Geen geheim in frontend. Geen nieuwe betaalde dienst. Geen wijziging andere edgefuncties, West, labels of printqueues.

## Releaseprocedure (nog niet live uitgevoerd)
1. Accepteer dit concept: geregistreerde migratie 0084 gaat mee. Voorbeeldgegevens uit dit concept gaan niet mee naar de app.
2. Deploy **alleen `foodbar-keuken-vertalen`** uit dezelfde geaccepteerde commit via de ondersteunde afzonderlijke edgefunctie-uitrol. Controleer receipt/status en versie; geen andere functies deployen.
3. Publiceer de website uit dezelfde commit. Oude frontend blijft compatibel met de additieve migratie en nieuwe functie; nieuwe frontend toont bron wanneer de functie nog ontbreekt.
4. Zet de Foodbar-keuken-iPad op Keuken. Controleer drie fases en NL/EN/ES met origineel. Bediening/West gebruiken de nieuwe AI-functie niet.

**Dit concept heeft alleen zijn lokale functie gebruikt. Geen productie-edge-deploy, websitepublicatie of prints uitgevoerd.**

## Herhaalbare tests
- `bunx vitest run src/lib/keukenFases.test.ts src/lib/keukenVertaalWeergave.test.ts src/lib/takenApparaat.test.ts src/lib/taalTerugval.test.ts src/i18n/talen.test.ts src/lib/mep-hoeveelheid.test.ts src/lib/mepInklap.test.ts supabase/functions/foodbar-keuken-vertalen/logica.test.ts --maxWorkers=2`
- `bun test src/test/designregels.test.ts`
- `deno check --node-modules-dir=none supabase/functions/foodbar-keuken-vertalen/index.ts`
- `python3 tests/release/foodbar_keuken_backend.py`
- `python3 tests/release/foodbar_keuken_model.py` na testaanmelding en voorbeeldgegevens: echte NL→EN/ES en ES→NL, 404 voor bedieningsbron, 400 voor West-aanvraag.
- `python3 tests/e2e/foodbar_keuken.py`: echte normale UI, iPad 820×1180, bronbewerking/ES-opslaan/terug NL, historie/beheer en bediening. Alleen lokale draft.

## Aandachtspunten
Het gedeelde account kan fysiek keuken en bediening niet server-side onderscheiden: iPad-instelling bepaalt presentatie, niet identiteit. De server controleert echte Midsland-rechten en bronregels. Een bevoegde Midsland-gebruiker kan de keukenfunctie rechtstreeks aanroepen; de UI doet dit alleen op Keuken.

Onzekere of geweigerde modeluitkomsten blijven bron; er is geen automatische nieuwe generatie voor die inhoud. Verander inhoud alleen wanneer dat operationeel nodig is. Een fysieke iPad/Safari-test is niet uitgevoerd; geautomatiseerde Chromium-controle op iPad-afmetingen wel. AI-kwaliteit voor niet-geteste bedrijfsjargon moet door team beoordeeld blijven.

## Geobserveerde resultaten
- Gepubliceerde basis gecontroleerd via echte publishmetadata; beginwerkboom exact die release.
- Echte gateway: nieuwe modelresultaten HTTP 200 voor NL→EN, NL→ES, ES→NL; oorspronkelijke afkorting XQZ als onzeker gemarkeerd. Receptnaam, ½ GN 1/4, 250 ml, 20 g, 2 uur, 7 °C en 14:30/15:00 behouden. Eén eerdere grammaticale herschikking werd veilig afgewezen; aangescherpte instructie en nieuwe promptversie leverden valide vertaling.
- Ingelogde UI: drie fases, wisselen, historie, beheer/directe Borrel-link, ES-bronbewerking en opgeslagen ES terug naar NL; bediening eigen overdracht + Borrel/Periodiek + MEP zonder nieuwe AI; storing toont bron; geen paginafouten.
- Race/offline: laat EN-antwoord na ES-wissel niet getoond; offline bron leesbaar; afdelingwissel behoudt bedieningstekst, nul nieuwe AI; West oorspronkelijke fases/Periodiek/overdracht en MEP zonder AI.
- Server: geen cliënttoegang tot cache of claim; RLS aan; verborgen Borrel/Periodiek-testrecords blijven bestaan. Gelijktijdige identieke aanvragen geven hetzelfde cacheantwoord zonder generatie.
- 30 gerichte Vitest-tests + 4 ontwerpregels geslaagd; Deno functiecheck geslaagd; actuele preview build OK.

## Laatste normale werktests
- Via bestaande beheervraag naar Bediening en terug naar Keuken: geslaagd; drie fases en verborgen keuzes opnieuw bevestigd.
- Receptdetail met 250 ml kokosmelk/20 g tahini en Engelse instructie: geslaagd; originele MEP-titel in editor bevestigd. Namen en beschermde eenheden (zoals `2 uur`) blijven letterlijk Nederlands, ook in een Engelse/Spaanse zin. Dit is de expliciete behoudstrategie, geen volledige vrije vertaling.
- Nieuwe synthetische typefout `koelng`, afkorting `ctrl`, MEP/THT/FIFO en XQZ: echte EN/ES-resultaten veilig; XQZ blijft onzeker en bron wordt aangeboden.
- Vijf-minuten-terugval: twee bestaande gerichte tests geslaagd; volledige vijf minuten stilzitten in browser niet voltooid (versnelde klokcontrole niet betrouwbaar), dus dit praktijkpad is nog niet bewezen.
- Geen fysieke iPad/Safari-test en geen live rollout; afzonderlijke functie-uitrol blijft vereist naast websitepublicatie.
