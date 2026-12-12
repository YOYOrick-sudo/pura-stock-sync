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
- Classificatie: menu **UI**; kasrouteblokkade **logic met query-preventie**; MEP-aanvulling **UI/edge function** waar bronvelden ontbreken. Een aanvullende geregistreerde wijziging voor kostenbewaking/cacheherstel kan nodig zijn; bestaande cachemigratie wordt niet herschreven. Deze raakt alleen dit concept en gaat pas na acceptatie mee naar de app.
- Een reactieve routewrapper gebruikt de bestaande locatiecontext en apparaatinstelling en rendert de kaspagina pas wanneer toegestaan.
- Bestaande servercontrole en vertaalcache blijven leidend; eventuele ontbrekende recept-/methodevelden gaan via de bestaande geautoriseerde bron-ID, niet via vrije cliënttekst.

## Herstelpunten uit review 22d1
- **Betekenis boven letterlijk maskeren:** gewone ingrediënten zoals ui, melk en pinda vertalen; uitgeschreven tijdseenheden vertalen (`2 uur` → `2 hours` / `2 horas`). Bescherm getalswaarden en specifieke namen/merken, niet alle ingrediëntnamen.
- **Controle per instructie/frase:** vergelijk de concrete verboden handeling, allergenen/ingrediënten en getal-plus-eenheidsbetekenis in NL/EN/ES. Normaliseer accenten zoals `géén`; een behouden ontkenning elders in het veld telt niet als bewijs. Detecteer weglating, verwisseling zoals pinda→zuivel en toegevoegde veiligheidsclaims. Bij niet aantoonbaar behouden betekenis: onzeker markeren en bron tonen; geen absolute AI-veiligheidsgarantie.
- **Bruikbaar eerste bezoek:** vervang de globale 30-itemsblokkade door begrensde, gededupliceerde verwerking met wachtrij/backpressure en kostenbewaking op werkelijk gegenereerde tekst. Meer dan 30 MEP-items met drie talen mogen niet permanent vastlopen. Cacheopruiming verwijdert alleen veilig vervangbare afgeronde resultaten, nooit een onzekere lopende claim.
- **Foutafhandeling:** onderscheid bewezen niet gestarte generatie van een onbekende uitkomst. Alleen bewezen veilige tijdelijke fouten krijgen begrensd herstel met wachttijd; een onbekende uitkomst wordt niet opnieuw gegenereerd. Gedeelde claims voorkomen parallelle uitvoering en identieke aanvraagstormen.
- **Vaste checklist:** NL/EN/ES als vooraf vastgelegde vertalingen, zonder runtime AI-kosten. Controleer de PDF-referentie 32/33/41/41 met 27 subtaken en 9 sterren. Dubbele afsluitteksten houden afzonderlijke afvinkidentiteiten per kant. De genoemde checklist-PDF is nog nodig; geen ontbrekende taakteksten verzinnen.
- **Uitrol:** na akkoord exact de afzonderlijke productie-edgeactie uitvoeren indien daarmee expliciet ingestemd is, versie en releasepunt verifiëren en rapporteren. Website niet publiceren. Tot die toestemming alleen concepttests, geen productie-uitrol.
