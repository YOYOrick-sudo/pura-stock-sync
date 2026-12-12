# Foodbar-keuken – releasecontrole

Basis: gepubliceerde commit `2926b254ebe1c13b0784d258f27c8cadddcaf3a6` (11 december 2026, 23:05:37 UTC).

## Wijzigingen
- `keukenFases`: uitsluitend Midsland + Keuken krijgt open/tussen/sluit, inclusief automatische selectie en verborgen keuzeherstel; FohTasks, TakenAdmin en TakenBeheer gebruiken die regel. Geen taak-/templatewijzigingen.
- `foodbar-keuken-vertalen`: bestaande SDK, model `openai/gpt-6-astra`, native Responses-stream volledig geconsumeerd. Geen inference-timer, geen applicatie-retry. Auth via getUser, bestaande `heeft_vestiging`, bron-RLS; cliënt levert alleen bron-ID/kind/taal en vaste locatie/afdeling.
- `0084_foodbar_keuken_vertaling_cache`: server-only RLS-cache, service-role-only atomische claim, vervangen door 0085/0086: maximaal 3 gelijktijdige claims, 600.000 gewogen brontekens/uur en 2.000.000/dag, maximaal 2000 cache-items, 30 dagen retentie. Mislukt/onzeker is geen automatische replay; stale pending wordt als onzeker teruggegeven. Opruiming bij nieuwe claims, geen cron.
- Bronvelden en receptcontext worden alleen gelezen, minimaal tekstpakket (max 24.000 tekens/60 velden). Cache op inhoud, taal, locatie/afdeling, namen en promptversie. Getallen/eenheden/tijden/productnamen beschermd; structurele controle op aantallen, volgorde, opmaak en ontkenningen, plus modelbetekenischeck. Onzekere afkortingen tonen origineel en waarschuwing. Geen AI-allergiegarantie.
- Read-only weergave in MEP-dag, week en bestaande planning/per-persoon; receptinhoud opvraagbaar bij gekoppelde taak. Keukenoverdracht heeft vertaalde leesweergave en broneditor; autosave blijft bron opslaan. Afdelingswissel remount alleen de Midsland-overdracht. Bronvergelijking weigert achterhaalde resultaten.
- Geen geheim in frontend. Geen nieuwe betaalde dienst. Geen wijziging andere edgefuncties, labels of printqueues. West krijgt uitsluitend de bestaande MEP-taakdetailverbetering uit het vervolg van 12 december; andere West-modules blijven ongewijzigd.

## Releaseprocedure (nog niet live uitgevoerd)
1. Accepteer dit concept: geregistreerde migraties 0084–0087 gaan mee. Voorbeeldgegevens uit dit concept gaan niet mee naar de app.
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
- Receptdetail met 250 ml kokosmelk/20 g tahini en Engelse instructie: geslaagd; originele MEP-titel in editor bevestigd. Deze oude 22d1-uitkomst is hersteld: gewone ingrediënten en tijdseenheidswoorden worden nu vertaald; specifieke namen en getalswaarden blijven behouden.
- Nieuwe synthetische typefout `koelng`, afkorting `ctrl`, MEP/THT/FIFO en XQZ: echte EN/ES-resultaten veilig; XQZ blijft onzeker en bron wordt aangeboden.
- Vijf-minuten-terugval: twee bestaande gerichte tests geslaagd; volledige vijf minuten stilzitten in browser niet voltooid (versnelde klokcontrole niet betrouwbaar), dus dit praktijkpad is nog niet bewezen.
- Geen fysieke iPad/Safari-test en geen live rollout; afzonderlijke functie-uitrol blijft vereist naast websitepublicatie.

## Reviewherstel en kasaanvulling – definitieve conceptversie
- Kasmenu: `useNavigatieItems` filtert alleen Midsland + Keuken; dezelfde bron voedt zijbalk en mobiel Meer. `KeukenKassaGuard` wacht op locatie en stuurt beide kasroutes naar Dashboard vóór kaspagina/managerguard worden gemount. Ingelogde normale apparaatwissel Bediening→Keuken→Bediening op 820×1180 en 390×844 geslaagd; beide directe links nul kasgegevensverzoeken. Bediening en West houden routes en bestaande rechten.
- Beide MEP-stromen: dag/week en oude planning/persoonsweergave lezen alleen vertaalde tekst; opmerkingen in de planning zijn nu ook vertaald. Geopende receptdetails bevatten ingrediënten, bereiding, stappen en taakgebonden methode of bestaande receptmethodes voor planning. Broneditor en labelproducer blijven bron gebruiken; geen printopdracht aangemaakt.
- Model: `openai/gpt-6-astra`, SDK 0.2.1, prompt `keuken-v6`. Alleen numerieke waarden en specifieke receptnamen beschermd; gewone ingrediënten niet. Concrete frasecontrole met accentnormalisatie, specifieke ingrediënten/allergenen/verboden, getal+eenheidsbetekenis en extra veiligheidsclaimcontrole, daarna onafhankelijke semantische modelreview. Bij afwijzing bron + waarschuwing. Geen garantie dat alle vrije tekst semantisch bewijsbaar is.
- Echte gateway v5: ui→onion/cebolla, melk→milk/leche, pinda→peanut/cacahuete, 2 uur→2 hours/2 horas; ‘géén pinda’, ‘niet opwarmen’, 7 °C en ambigu XQZ behouden. v6: echte planning-recept/methode EN/ES bevestigd met 250 ml, 20 g, 1 onion/cebolla, 2 hours/horas en verbod op peanuts/cacahuetes. Eén THT-instructie en één v6-verwarmingsverbod werden door onafhankelijke review als onzeker afgewezen: bron getoond, geen automatische herkansing. Echte ES→NL met 2 uur en Geen noten bevestigd.
- Kosten/dedup: lokale queue max 2; server max 3 actieve claims. Budget telt beide modelstappen conservatief op brontekens, ook herstelpogingen; afzonderlijke server-only kostenlog blijft bestaan bij cache-evictie. 40 verschillende claims geslaagd; volle 2000-resultaatcache ruimt alleen afgeronde resultaten op. 33×3 lokale aanvragen in gerichte test afgerond, geen globale 30-itemslimiet.
- Herstel: alleen SDK `not_started` bij tijdelijke rate/network/timeout mag na wachttijd maximaal één extra claim krijgen. Fouten tijdens stream of na eerste generatie worden onzeker en niet herhaald. Gesimuleerde bewezen prestart-fout → pending zonder generatie → echte modelgeneratie → identiek cacheantwoord, max 2 pogingen bevestigd. Dit was een geïnjecteerde fout, geen claim dat de provider zelf een storing had.
- 43 gerichte tests geslaagd, 4 ontwerpregels geslaagd, Deno functiecheck en actuele preview build OK. Bestaande volledige taak/historie/beheer/overdracht-flow opnieuw geslaagd, inclusief ES-bronbewerking/ES→NL en Bediening nul AI. Race/offline/West opnieuw geslaagd.
- Vaste keukenchecklists gebruiken woordenboeken en opgeslagen Engelse snapshots, nooit runtime AI. Onbekende vaste tekst blijft bron. De volledige PDF-referentie 32/33/41/41, 27 subtaken, 9 sterren en beide kanten is **niet geverifieerd**: checklist-PDF ontbreekt. Geen ontbrekende taakinhoud verzonnen en geen afvinkrecords samengevoegd.

### Exacte productieactie na apart uitrolakkoord
1. Accepteer dit concept zodat geregistreerde wijzigingen 0084/0085/0086/0087 meegaan; dit concept heeft eigen data, die niet naar de app meegaat.
2. Vanuit precies de geaccepteerde releasecommit: `supabase--deploy_edge_functions` met `{"function_names":["foodbar-keuken-vertalen"]}`. Geen andere functie en geen websitepublicatie.
3. Controleer de deploymentreceipt op status en werkelijk gerapporteerd functieversienummer; test de gekozen bron en bevestig de bijbehorende releasecommit. Een productieversienummer is nu **niet bevestigd**, want geen productie-uitrol uitgevoerd. De bronversie van dit concept is `keuken-v6`.
4. Yorick verzorgt websitepublicatie pas na die controle. De frontend toont de bron wanneer de functie ontbreekt.

Laatste toegangsregressie: geërfde clientrechten op kostenlog expliciet ingetrokken met 0087; backendtest cache/claim/kostenlog server-only opnieuw geslaagd.

## Vervolg 12 december — bestaande MEP-taakdetails, West én Midsland
- Alleen `MepTaakBewerken` en de bestaande afrondcallback van `MepDag` veranderen. De echte dagroute en de week→dag-ingang blijven behouden; de aparte Planning/Per-persoon-stroom wordt niet omgebouwd.
- De taak opent in leesmodus met gelabelde datum, deadline, persoon, handeling, prioriteit, notitie en aanwezige hoeveelheid/eenheid. Alleen lokaal op deze dialoog wordt Radix-openfocus naar de statische taak-kop gezet. Focus-trap blijft actief en de oorspronkelijke taakknop krijgt focus terug bij sluiten.
- Bewerken toont bronvelden zonder automatisch tekstfocus te geven. Alleen Opslaan schrijft. Annuleren, kruisje, Escape en buitenklik verwerpen de lokale wijziging. Dit vervangt bewust het oude automatisch opslaan bij sluiten: het team moet gewijzigde taken met Opslaan bevestigen.
- Afronden gebruikt de bestaande `MepAfrondDialog` en bestaande mutaties/labelproducer; geen printercode, queue of andere West-module veranderd. Vertaling blijft read-only, bronbewerking blijft origineel.
- Drie herkenbare voorbeeldtaken zijn uitsluitend aan deze draft toegevoegd. De werktests bewaren een tijdelijke notitie via de normale UI, lezen haar terug en herstellen daarna de bron via dezelfde UI. Geen Devi-mutaties.
- Deze aanvulling vereist geen extra migratie of edgefunctie-uitrol. De eerdere 0084–0087 en `foodbar-keuken-vertalen` blijven onderdeel van dezelfde releaseprocedure hierboven; er is niets gepubliceerd.
- Gerichte release-regressies: 47 Vitest-tests en 4 ontwerpregels geslaagd. De preview meldt build OK.
- Een Chromium-focuscontrole bewijst dat geen tekstveld bij openen actief is; het zichtbare softwaretoetsenbord op een fysieke iPad/Safari is hiermee niet rechtstreeks getest.
- Herhaalbare detailtest: `python3 tests/e2e/mep_taakdetails.py` na draft-voorbeeldgegevens en `lovable auth-session --json --create-test-user` met bestaande managerrechten voor beide locaties. Deze test volgt echte taakknoppen, de week→dagroute en de bestaande afrondflow; geen afronding of print wordt uitgevoerd.
- Voor Safari-achtige touchfocus wordt de daadwerkelijke rij-knop expliciet meegegeven als focus-terugkeerdoel. De test onderdrukt de normale mousedown-focus, zodat focusherstel niet toevallig afhankelijk is van Chromium-knopfocus.
- De uitgebreide week-voorbeeldlijst toont maximaal vier previews. De nieuwe synthetische `TEST Week recept` krijgt daarom een expliciete voorbeeldvolgorde/prioriteit om het bestaande recept-entrypoint betrouwbaar te testen; geen bestaande taakvolgorde of rechten gewijzigd.
- De oude stroomtest eiste ten onrechte de door de onafhankelijke review afgewezen tekst “Do not heat”. Deze test controleert nu expliciet de behouden bronverboden “Géén pinda toevoegen. Niet opwarmen.” én dat de afgewezen Engelse combinatie niet wordt getoond. De modelveiligheidscontrole zelf is niet gewijzigd of versoepeld.
- `mep_taakdetail_vertaling.py`: echte EN/ES-modeltekst in de geopende taakkaart geverifieerd, daarna de exacte Nederlandse bron in de editor. Mobiel en liggend expliciete tekstfocus gecontroleerd. Dit gebruikt echte synthetische gatewayresultaten uit deze draft (EN `Cut 2 onion. Do not add peanuts.`, ES `Corta 2 cebolla. No añadir cacahuete.`), geen gemockte vertaling. Een afzonderlijke huidige functieaanvraag gaf HTTP 200 met `cache:true` en veilige velden.
- De taakkaart gebruikt nu exact dezelfde vertaalversie als de dagrij, inclusief recept-ID. Zo wordt de al geladen vertaling direct hergebruikt, zonder een tweede wachtrijpositie of extra modeluitvoering. Proeven die dezelfde voorbeeldtaak wijzigen en vertalen worden na elkaar uitgevoerd, omdat gelijktijdig gewijzigde bron terecht als bronterugval kan worden weergegeven.

## Vaste Midsland-keukenlijsten (pdf)
- Bron: `src/lib/keukenPdfLijsten.ts` (NL/EN/ES). SQL gegenereerd met `bun scripts/genereer-keukenlijsten-sql.ts` → `db/releases/midsland-keukenlijsten.sql`.
- Releaseactie: migraties 0088 (kolommen, triggers, import) en 0089 (herhaalcontrole, faalt als een tweede import iets toevoegt) draaien automatisch bij accepteren. Opnieuw uitvoeren: `select public.importeer_midsland_keukenlijsten();` als service/migratie (niet vanuit de app). Fase met eigen actieve keukenlijst → overgeslagen met melding.
- Edge functie `reset-daily-tasks` kopieert de nieuwe velden: mee uitrollen met `supabase--deploy_edge_functions` `{"function_names":["reset-daily-tasks","foodbar-keuken-vertalen"]}`.
- Getest: 12 Vitest (32/33/41/41, 27 sub, 9 ★, koppen, getallen/°/%/ontkenningen/merken in 3 talen), import 2× = 0 extra, browser `tests/e2e/foodbar_keuken_pdflijsten.py` (aantallen per fase, warme/koude kant los, subtaak, NL/EN/ES zelfde vinkjes, herladen, patisserie, bediening ziet niets, geen AI).
