# Aanvulling op dezelfde Foodbar-release

De keuken-iPad in Midsland houdt de drie takenlijsten, eigen overdracht en automatische inhoudsvertaling. Kassatelling verdwijnt daar uit zowel de zijbalk als mobiel Meer. Een opgeslagen directe kaslink opent het Dashboard, zonder de kaspagina te laden of kasgegevens op te halen.

## Wijzigingen
- Gebruik één apparaat-/locatieregel voor het gedeelde menu en beide kasroutes: alleen **Midsland + Keuken** wordt geblokkeerd.
- Plaats de doorsturing vóór het tonen van Kassatelling en Kas-controle. Bestaande aanmelding en managercontrole blijven intact.
- Controleer en vervolledig beide MEP-stromen: MepDag/MepWeek én MepPlanning/MepPerPersoon, inclusief instructies, opmerkingen en vanuit deze schermen geopende recept- en methodetekst.
- Vertaling blijft een leesweergave. Bewerken en bestaande labelopdrachten blijven uitsluitend de oorspronkelijke gegevens gebruiken. Geen echte printopdrachten tijdens tests.

## Praktijk en grenzen
Keukenmedewerkers gebruiken de ingestelde iPad tijdens de dienst; na wisselen naar Bediening komt Kassatelling weer terug. West blijft ongewijzigd. Een ontbrekende of vergeten apparaatinstelling blijft het bestaande bedieningsgedrag geven.

De iPad-instelling is geen nieuwe accountbeveiliging: het gedeelde account houdt zijn bestaande rechten. Er worden geen rollen, gegevensrechten, kasrecords of printstromen veranderd. Bij een vertaalstoring blijft de bron leesbaar.

## Technisch
- Classificatie: menu **UI**; kasrouteblokkade **logic met query-preventie**; MEP-aanvulling **UI/edge function** waar bronvelden ontbreken. Geen nieuwe databasewijziging voorzien.
- Een reactieve routewrapper gebruikt de bestaande locatiecontext en apparaatinstelling en rendert de kaspagina pas wanneer toegestaan.
- Bestaande servercontrole en vertaalcache blijven leidend; eventuele ontbrekende recept-/methodevelden gaan via de bestaande geautoriseerde bron-ID, niet via vrije cliënttekst.
