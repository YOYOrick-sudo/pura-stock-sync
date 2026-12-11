## Echte werktests en oplevering
De draft heeft eigen, gescheiden gegevens. Ik voeg uitsluitend **synthetische voorbeeldgegevens** aan dit concept toe; die komen niet in de gepubliceerde app terecht. Geen echte prints of operationele opdrachten.

1. Eerst kolommen, bestaande rechten en migratieregister controleren. Voorbeeldgegevens via `db/seed.sql`: realistische keuken-MEP en keukenoverdracht, inclusief bestaande NL- en ES-bronnen, GN-bakken, afkortingen, typefouten, tijden/temperaturen, allergenen en expliciete ontkenningen.
2. Gerichte tests voor precies drie keukenfases, verborgen selectie/herstel, historie en beheer; regressies bewijzen de bestaande bediening-/West-regels.
3. Echte gatewayvertalingen van synthetische tekst: NL→EN, NL→ES, ES→NL. Concrete vergelijking van hoeveelheden, opmaak, namen, veiligheidsbetekenis en onzekerheden. Aanvraagbewijs vastleggen zonder geheimen of echte bedrijfsinhoud.
4. Inloggen als geschikte testgebruiker en normale schermen bedienen op iPad-formaat: Vandaag, fasewissel, historie, beheer, MEP openen/details/recepttekst, overdracht opslaan/teruglezen, taalwissels, origineel bekijken en bewerken.
5. Snelle taal-/afdelingswissels tijdens een lopende vertaling; offline en foutantwoord; dubbele aanvraag/cache; bronwijziging; automatische terugval naar NL. Midsland-bediening en West afzonderlijk doorlopen en nul nieuwe AI-aanroepen bevestigen.
6. Automatische tests en actuele preview-fouten controleren. Afsluiten met commit, concrete testuitkomsten en eventuele beperkingen; niet als af melden wanneer de echte gateway of centrale schermflow niet werkt.

## Technische afbakening
- Taken: `src/components/foh/FohTasks.tsx`, toepasselijk `ListManager`/takenbeheer en gedeelde scope-/fasehelper met gerichte tests.
- Vertaling: nieuwe afgebakende hook/weergave voor Midsland-keuken, aangesloten op de bestaande MEP-flow en `src/components/HandoverCard.tsx`. De bestaande save-handlers blijven brontekst verwerken.
- Server: één nieuwe keukenvertaalfunctie onder `supabase/functions`, SDK-contract en gegenereerde modellen, server-only cache/claimondersteuning met één geregistreerde migratie en expliciete rechten. Geen wijziging aan andere AI-functies of printers.
- Na schema-inspectie de exacte cachevelden/rechten vastleggen; geen overbodige nieuwe tabellen.
- Functie in dit concept testen en gereedmaken met de website. Bij acceptatie gaan geregistreerde structuurwijzigingen mee, maar de eigen voorbeeldgegevens niet. **Geen live-uitrol of websitepublicatie in deze opdracht**; de oplevering noemt expliciet welke functiedeploy nog onderdeel van de release is.

## Praktische risico's en afspraken
Tijdens een drukke dienst kan een verkeerde vertaling leiden tot verkeerd bereiden of een allergenenfout. Daarom bron beschikbaar houden, kritieke waarden controleren en bij twijfel bron tonen; AI is geen allergiegarantie. Het team bewerkt steeds het origineel, nooit de vertaalde weergave. Bij uitval kunnen ze blijven lezen en de bestaande normale werkwijze gebruiken. Cachegroei is begrensd; historische taken blijven behouden.

**Geen open inhoudsvragen:** de gevraagde afbakening is duidelijk. De belangrijke technische beperking is dat een gedeeld account geen afzonderlijke serveridentiteit per iPad geeft.
