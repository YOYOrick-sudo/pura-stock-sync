## Pincode: vastgesteld en nog te bevestigen
De brede audit zegt alleen dat één pagina achter een pincode niet is geopend; hij noemt geen route. De huidige bron bevestigt **/personeel**: ingelogd plus manager/owner/admin, titel Planning, keypad vóór de personeelsomgeving (tijdlijn, wonen, collega's, instellingen), ontgrendeling gedurende de browsersessie. Dit is de eerste kandidaat, geen bewezen identificatie van de auditpagina. Onderhoud heeft daarnaast een eigen toegangsstroom; inventariseer en test ook die als de audit niet preciezer beschikbaar komt.

Test verkeerde invoer en geldige geautoriseerde invoer met echte cijfertoetsen, zonder een ontgrendeld vlaggetje te injecteren. Codes alleen tijdens de proef uit lokale testconfiguratie of procesomgeving lezen; nooit opslaan in testbestanden, rapporten of screenshots. Verifieer refresh en vergrendelen volgens het bestaande ontwerp. Als een geldige lokale autorisatie niet veilig beschikbaar is, benoem dat als blokkade en wijzig de beveiliging niet.

## Verificatie en oplevering
- **Taken:** vaste keuken- én bedieningstaak via beheer; dagelijkse en periodieke taken in beide richtingen na afdelingswissel, refresh en vertraagde oude antwoorden; Enter en Bevestigen mogen geen afdeling kiezen.
- **Overdracht:** eigen berichten per afdeling; NL/EN/ES-knoppen en feedback; werkelijk offline typen, weer online en refresh, zonder verlies of kruising van concepten.
- **Routes:** iPad-controle in alle drie talen, inclusief normale rollen, details, fout-/lege staten en toegestane handelingen. Telefoon: Meer, onderbalk, dashboardtelling, taal- en locatiekeuze.
- **West:** vóór/na dezelfde fixtures en taalkeuze vergelijken voor menu, dashboard, taken, overdracht, gedeelde pincode-/beheeronderdelen en printvoorbeeld; ook Midsland → West → Midsland en geen locatie.
- **Taal:** refresh behoudt de keuze; vijf minuten inactiviteit reset; aanraken herstart de termijn. Locale-sleutels, datum/getalformattering en langere Spaanse teksten controleren.
- Alleen deze draft heeft eigen wegwerpdata. Tests gebruiken unieke run-ID's en ruimen alleen eigen fixtures op; bestaande voorbeelddata blijft behouden. Printen, bestellen en externe acties worden niet uitgevoerd.
- Draai gerichte unit-/regressie- en herhaalbare browsertests. Controleer de automatische build/typechecksignalen; geen handmatige projectbuild vanwege de platformregels.
- Finale rapportage: exact commit, route/rol/taal-uitkomsten, pincode-uitkomst, West-bewijs, ontbrekende dekking en concrete blockers. Geen algemeen 'klaar' zonder bewijs.

## Technisch
**Categorie:** UI + lokale presentatielogica + testwerk; geen nieuwe libraries, databasewijzigingen of edge-uitrol. Gebruik bestaande react-i18next-sleutels en een expliciete Midsland-weergaveafscherming. West behoudt per gedeeld onderdeel de oude vertaalde of Nederlandse weergave; de globale taalstatus niet forceren. Bestaande `useFoodbarTekst`, afdelingsfilters, verzoekscope en overdrachtconcepten blijven leidend.

Bestanden: relevante `src/pages`, hun gedeelde `src/components`, `src/i18n`, bestaande taalhulpen en `tests/e2e`; gerichte tests naast de bestaande tests. Bewaar de presentatie-/locatiekeuze als één regel in AGENTS.md.

## Praktijkrisico's
Een verkeerde taalafscherming kan West veranderen of een gemengde Midsland-pagina geven: daarom vooraf baseline en per route vergelijking. Een verkeerde tekstvervanging kan opgeslagen statuswaarden raken: vertaal uitsluitend weergave, nooit operationele waarden. Een oude reactie kan opnieuw de verkeerde afdeling tonen: behoud de goedgekeurde scopes en herhaal beide racetests. Wifi-uitval tijdens overdracht moet lokaal blijven herstellen. Er komen geen nieuwe dagelijkse lijsten of groeidata bij; bestaande bewaartermijnen blijven gelijk. Het team hoeft geen nieuwe afspraak te leren, behalve de bestaande iPad-keuze Keuken/Bediening.