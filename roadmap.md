# Roadmap
- [x] Finale toegankelijkheidspatch: beide SHA-256 en exacte src-tree 1b00cb0 verifiëren; sluitlabels Midsland/West testen en vastleggen, niet publiceren.
- [x] Aangeleverde Midsland/West-patch met beide SHA-256 controleren; exacte fc15-boom toepassen, strijdige tussenbron verwijderen en lokale hertest/definitieve commit, geen publicatie.
- [x] Midsland-kandidaat vervangen door de aangeleverde geteste fc15-patch; Planning, onderhoud, taken/overdracht en race herhaald. Onafhankelijke West-vergelijking met gepubliceerde 275ecb1a en complete eindsuites blijven bij vrijgavecontrole.
- [x] MEP: eigen lijst bovenaan, aanvragenblok inklapbaar en vanzelf open bij nieuwe aanvraag
- [x] Keukenpersonen Midsland: Kevin/Ina gearchiveerd, Alison/Sare/Michelle toegevoegd
- [x] Stickerproducten per vestiging; recepten gedeeld zoekbaar in Snel printen
- [x] Taalknop NL/EN/ES in sidebar met terugval naar NL na 5 min; menu + MEP-dagscherm vertaald
- [ ] Vertaling uitbreiden module voor module (keuken rest: stickers, recepten; daarna Bediening e.a.)
- [ ] Automatische vertaling van ingevoerde inhoud (recept-/gerechtnamen) naar EN/ES
- [ ] Gebundeld Midsland-herstel 25 nov: alle 19 losse en 3 samengestelde bronmanden volledig controleren; nieuwe eigenaar-veganbevestigingen, bewezen betaalde modifiers inclusief netto/bon/betaling, Orange-waterkeuzes en strikte appelsapprijs. Begrensde oorspronkelijke-order/boninspectie via server-side tokenbeheer; alleen noodzakelijke backenduitrol, normale fictieve POST/GET-replays en nul verzendpogingen. Planner/West/live/printers/menuprijzen intact.
- [x] Afzonderlijke eigenaarcorrectie Hula (uitgerold 24 nov): standaard-veganbevestiging intrekken voor Klein/Groot; Vegan en toepasselijke aliassen duidelijk afkeuren, gewone maten en onafhankelijk geldige keuzes behouden. Alleen orderverwerking/documentatie/tests en relevante functies, nieuwe normale testontvangsten met nul pogingen; geen Saté/Bietenburger-wijziging in deze opdracht.
- [x] Saté-glutenvrijblokkade vervallen (Yorick 24 nov): webmenu leidend; Saté GF behoudt modifier 263905 + regeltekst. Test TEST-EB-SATE-20261124123144 test_ok, 0 pogingen.
- [x] Gerichte Midsland-dieetcontrole: eigen Midsland-website en Yorick leidend, geen receptonderzoek/-blokkades. Hummus/bloemkool Vegan bevestigen, bloemkool Glutenvrij met regelnotitie, Saté Glutenvrij met echte modifier en ‘zonder gefruite uitjes’ per aangevinkte regel; gewone saté/historie intact. 470 netwerkloze tests en beide functiechecks geslaagd; alleen bestelling/beheer uitgerold. 30 nieuwe normale testontvangsten TEST-EB-DIEET-20261123-180604-634f-* (17 test_ok / 13 afgekeurd), nul pogingen/kassaberichten/orders en geen gewijzigde gastnotities. Zes lokale bonopbouwscenario’s geverifieerd, geen dubbele automatische tekst. Betaald glutenvrij brood blijft geblokkeerd: bestaande mapping inactief en betaalde-modifiergegevens niet bevestigd. Geen menu-/prijs-/printer-/live-/FR01-wijziging.
- [x] Gerichte Hula-veganbevestiging: uitsluitend expliciete Klein/Groot en vaste IDs/PLUs/exacte prijzen, rauwe keuze behouden zonder kassamodifier; Glutenvrij en Uluwatu intact, Sashimi Vegan afgekeurd. 426 netwerkloze regressies en beide functiechecks geslaagd; uitsluitend bestelling/beheer uitgerold. 14 nieuwe normale testontvangsten TEST-EB-HULAV-20261123-114021-aa7c-* (6 test_ok / 8 afgekeurd) onafhankelijk teruggelezen, nul verzendpogingen/kassaberichten/order-IDs. Geen mapping-, live-, printer- of FR01-wijziging.
- [x] Midsland burgeruitbreiding: uitsluitend B215/3370275 en BPB6/4499175 combikoppelingen opgeslagen, optionele frietvariant met exacte €7 toeslag, gerecht/productgebonden extra’s met echte catalogus-toepasselijkheidscontrole en betaalde-modifierblokkade; twee betrokken functies uitgerold. 17 normale ontvangsttests teruggelezen (7 test_ok / 10 afgekeurd), per nummer nul pogingen/geen kassabericht/order-ID; afzonderlijke rooktest ook nul pogingen. Solokoppelingen kwamen tijdens uitvoering afzonderlijk beschikbaar en zijn alleen teruggelezen. Live=false; FR01/printers ongemoeid. Echte reguliere extra’s nog niet gekoppeld; lokale bewijstoetsing geslaagd, actuele kaart-/btwcontrole bij test-extra’s en vóór toekomstige liveverzending verplicht.
- [x] Eilandbezorger Midsland-bronnen geïnventariseerd: originele CSV 89 producten (80 aan/9 uit), 25 keuzes, alle 28 bestaande productmappings en live=false teruggelezen; volledig CSV-overzicht en bewijs-/beslislijst opgeleverd, geen operationele wijziging.
- [x] Vier Midsland-testontvangsten via bestaande ontvanger: actieve formaten Dh16/B140/B136/B141 opnieuw bevestigd; vier unieke TEST-EB-20261123-111220-0f6bdf-* nummers ieder POST 201/GET 200, database test_ok, één juiste regel/aantal 1, extras leeg, totaal €16,50/25/17/25,50, nul verzendpogingen, geen kassabericht/order-ID. Live=false opnieuw bevestigd; geen mappings of code gewijzigd. Nulmeting en overzicht v2 gecorrigeerd.
- [ ] Volledig assortiment: actueel topgroep/PLU↔ID/bezorgprijsbewijs blijft open; eerdere JSON-snapshots ontbreken. Dit blokkeert niet de vier ontvangsttests; FR01-werk behouden.
- [ ] Tijdelijke FR01-previewbediening op bestaande Eilandbezorger-pagina: plan ter goedkeuring; alleen huidige bevoegde persoonlijke eigenaarssessie, opgeslagen uitkomst en permanente vergrendeling, geen backend/publicatie.
- [x] FR01 datumverlenging naar 23 november: beide referenties delen ongewijzigde permanente order/poging; voorcontrole beide referenties en partneruitsluiting, 369 netwerkloze regressies en beide functiechecks geslaagd; alleen beheer/bestelling uitgerold, oude referentie actief geweigerd HTTP 400. Nul orders/pogingen en reguliere live uit teruggelezen; geen kassaverzoek.
- [x] FR01 uitsluitend voorbereid: eigen vaste artikelinhoud en permanente order/poging met GB07-beveiligingen; 363 netwerkloze regressies en beide functiechecks geslaagd; beheer én partnerontvangst na akkoord uitgerold; actieve onbevestigde actie HTTP 400 en partneruitsluiting HTTP 403 bevestigd; nul nieuwe orders/pogingen en live uit teruggelezen. Geen echte kassaverzending of aanmelding als Yorick. Eén bestaande voorraadtestaanroep compatibel gemaakt (13 tests geslaagd), geen gebruikersschermen gewijzigd.
- [ ] DE01 gestopt: delivery zonder adres/contact/dispatch is niet aantoonbaar veilig via het bevestigde L-Series schema; wacht op dat bewijs, geen uitvoerbare actie, order of poging.
- [x] GB07 uitsluitend voorbereid: vaste owner-only actie met permanente order/poging en GB06-beveiligingen toegevoegd; 332 netwerkloze tests en beide Deno-checks geslaagd; alleen beheer/bestelling uitgerold, actieve GB07-validatie HTTP 400 bij bevestiging=false bevestigd; nul GB07-orders/pogingen en live uit teruggelezen, geen Lightspeed-order-POST of instellingenwijziging. Uitvoering wacht op betaalinstellingcontrole en afzonderlijke opdracht; bestaande datumgrens blijft 22 november 2026 Amsterdam.
- [x] GB06: vooraf geen order/poging en live uit; vaste proef toegevoegd, 306 lokale tests en beide functiechecks geslaagd, uitsluitend beheer/bestelling uitgerold; als Yorick eenmaal HTTP 201 om 22:04:38 Amsterdam, order 19946163, één poging; UI toont In kassa, bonnummer niet beschikbaar, reguliere live uit.
- [x] GB05: vaste proef toegevoegd; 269 lokale tests en beide functiechecks geslaagd; alleen twee getroffen functies uitgerold; via Yoricks preview eenmaal geaccepteerd om 18:55:43 Amsterdam, HTTP 201, Lightspeed-order 19944975, één poging, reguliere live uit; fysieke afdruk niet bevestigd.
- [x] GB04 uitsluitend voorbereid: vaste owner-only actie met permanente order/poging, bestaande btw/schrijver hergebruikt; 254 lokale tests en beide Deno-checks geslaagd; alleen eilandbezorger-beheer/bestelling uitgerold, actieve GB04-validatie bevestigd zonder uitvoering; geen GB04-order/poging, GB01–GB03 en live-uit ongewijzigd.
- [x] GB03: vaste owner-only proef met eigen permanente order/poging toegevoegd; 228 lokale tests geslaagd; alleen beide betrokken functies uitgerold en GB03-validatie actief gecontroleerd; GB01/GB02 behouden en live uit.
- [x] GB03 eenmaal uitgevoerd: status verzonden, Lightspeed-order 19944303, één HTTP 201-poging; bon/betaalsaldo niet bevestigd wegens HTTP 401 bij uitsluitend lezend onderzoek, geen herverzending.
- [x] Eilandbezorger btw-correctie: actuele product-/taxclass-GET bevestigd, 204 lokale regressies en beide functiechecks geslaagd; uitsluitend twee kassafuncties uitgerold en alleen-lezen actief gecontroleerd; geen fysieke proef, GB01/GB02 behouden en live uit.
- [x] Eerste Ginger Beer-proef: strikte jsonb-vergelijking hersteld, veilige expliciete hervatting getest (147 tests), alleen beheerfunctie uitgerold; echte rij versie 3/geblokkeerd, nul pogingen en live uit gebleven.
- [x] Eenmalige Ginger Beer-kassaproef voorbereid: owner-only vaste opdracht, blijvende tweede-POST-blokkade, 82 lokale tests, alleen twee betrokken functies uitgerold; live uit, nul proeforders. Vaste klant-ID bij eindcontrole aanwezig, in deze beurt niet gewijzigd.
- [x] GB01 en GB02: elk eenmaal uitgevoerd en definitief geweigerd (HTTP 400), pogingen behouden; geen herverzending of volgende fysieke proef vrijgegeven.
- [x] Midsland-betaalwijze Eilandbezorger: gerichte GET bevestigd (HTTP 200); ID 285794 en typeId 4 opgeslagen en teruggelezen; live uit
- [x] Eilandbezorger: vaste Midsland-klant, gastnaam per order, contactgegevens weglaten, historische duplicaten behouden, lokale tests en instructie
- [ ] Begeleide FR01-frietproef uitvoeren — opdracht voor 23 november ontvangen; geblokkeerd doordat specifieke Yorick-preview-aanmelding gebruikersgoedkeuring vereist die deze context niet aanbiedt; eigen-accountaanmelding gaf niet het oorspronkelijke Pura-eigenaarsaccount. Geen uitvoering zonder juiste bevoegdheid; beide referenties zonder order/poging bevestigd.

## Eilandbezorger herstel 25-11 (Midsland, test)
- [x] Hula/Biet/Tom Kha Vegan informatief; betaalde sauzen/brood bewezen en vrijgegeven; drankcontrole
- [ ] Open (eigenaar/Karin): Bietenburger- en Hummus-Glutenvrij-vinkje, Lamsburger glutenvrij brood, appelsap €4 op EB-kaart
- [ ] Planner `eilandbezorger-ronde` nog op oude gedeelde code (betaalde opties blijven daar dicht) tot afzonderlijke uitrol

## 26-11 Eilandbezorger gratis sauzen + kaartcontrole
- [x] Sriracha/Sambal gratis (12 Midsland-rijen op 0), als keukeninstructie in direct én gepland kassabericht; bestelling/beheer/ronde uitgerold
- [x] Cron-sleutel heeft geen toegang meer tot kassa_inspectie
- [ ] Kaartbesluiten Yorick/Karin: 13 prijsverschillen, Jever Fun 0.0% ontbreekt, Funky Falcon 0.5% koppeling inactief, soep Klein €5,50 vs kassa €4,70
- [ ] Vertaling: Recepten, Gerechten, dashboard en overige schermen (MEP-kop, Snel printen en menu klaar)

- [ ] Vertaling hele app: ronde 1 keuken (Recepten/Gerechten-lijst gedaan; Ingrediënten, Bestelbord, receptdetail, Voorraad open), ronde 2 bediening, ronde 3 beheer, ronde 4 meldingen/inlog
- [x] GN-bakken als vaste eenheid (GN 1/1–1/9, halve bakken)

- [x] Foodbar: aparte keukenlijst per iPad (West ongewijzigd)

## Foodbar-keuken – goedgekeurd concept 11 december
- [x] Precies Openen/Tussen/Sluiten op Vandaag, historie, automatische fase en beheer; overige locaties ongewijzigd.
- [x] Brongebonden automatische MEP-/overdrachtvertaling NL/EN/ES met servercontrole, cache en veilige bronweergave.
- [x] Synthetische voorbeeldgegevens, echte gateway- en iPad-werktests, races/offline en West/bediening-regressie.
- [x] Release-instructie voor functie + website, bewijs en commit; niet publiceren.

## Aanvulling Yorick – dezelfde Foodbar-release
- [x] Kassatelling uit gedeelde menu-items alleen Midsland-keuken; beide kasroutes vóór paginamontage naar Dashboard.
- [x] Beide MEP-stromen en daar geopende recept-/methodetekst volledig nalopen; bronbewerking en labelpayload behouden.
- [x] Ingelogde iPad-apparaatwissel, zijbalk/mobiel Meer, nul kasverzoeken bij blokkade en regressies gezamenlijk testen.

## Onafhankelijke review 22d1 – noodzakelijke vertaalherstelpunten
- [x] Generieke ingrediënten en tijd-/eenheidswoorden vertalen; exacte waarden en herkenbare namen/merken behouden.
- [x] Controle per instructie/frase op specifieke verboden, allergenen, ontkenningen (incl. géén), hoeveelheidsbetekenis en geen nieuwe beweringen; twijfel toont origineel.
- [x] >30 MEP-items met drie talen praktisch ondersteunen, kostenbewaking/dedup behouden; veilige tijdelijke-foutafhandeling zonder dubbele generatie of verzoekstorm.
- [ ] Vaste NL/EN/ES-checklistvertalingen zonder runtime AI; PDF-aantallen 32/33/41/41, 27 subtaken en 9 sterren, onafhankelijk afvinken per kant (wacht op checklist-PDF).
- [x] Gerichte regressies en echte gatewaytest; exacte productieactie gedocumenteerd, geen publicatie.
- [ ] Productie-edge uitrol en bevestigd versienummer: wacht op apart uitrolakkoord na acceptatie.

## Vervolg Yorick – MEP-taakdetails West en Midsland
- [x] Bestaande taakrij → leesbaar detail met statische beginfocus; bewust naar bronbewerking, sluiten/annuleren zonder opslaan.
- [x] Datum/tijd, persoon, handeling, prioriteit, notitie en hoeveelheid duidelijk tonen; bestaande afrond-/printacties behouden.
- [ ] Beide locaties via echte dagroute en overige bestaande detail-ingangen testen; Midsland NL/EN/ES, focus-trap/terugkeer, wijzigen/annuleren/opslaan en staand/liggend/mobiel.
- [ ] Samenhang eerdere kas-/fasen-/overdracht-/vertaalherstel controleren; geen publicatie, geen Devi-mutaties, checklist-PDF blijft vereist.
- [x] Vaste Midsland-keukenlijsten uit vier pdf's (Openen/Tussen/Sluiten warm+koud) met herhaalbare import
