## Gezamenlijke verificatie
- Gerichte tests: beide kasadressen geblokkeerd bij Midsland-keuken, toegestaan bij Midsland-bediening en West; bestaande managerrechten ongewijzigd.
- Normale ingelogde iPad-flow: Bediening → Keuken → Bediening via bestaande apparaatkeuze; controle van zijbalk en mobiel Meer.
- Netwerkcontrole: directe kaslinks op keuken-iPad gaan naar Dashboard en veroorzaken **nul kasgegevensverzoeken**.
- Beide MEP-stromen met synthetische voorbeelden in NL/EN/ES; recept-/methodetekst openen, bron bewerken, bronlabelpayload controleren zonder te printen.
- Herhaal drie fases, historie/beheer, eigen overdracht, echte modelvertaling, taal-/afdelingsrace en offline bronweergave; regressie Bediening en West zonder AI-aanroepen.
- Controleer actuele preview en leg resultaten en eventuele niet-bewezen paden vast in het bestaande releaseverslag. Commit dezelfde conceptrelease; geen acceptatie, productie-uitrol of publicatie.

## Extra regressies voor vertaalherstel
- Concrete NL/EN/ES-tests voor ui/melk/pinda, `2 uur`, `géén pinda`, twee afzonderlijke zinnen waarvan één verbod wegvalt, pinda→zuivel, een extra onterechte claim en ambigu jargon.
- Hoeveelheden/temperaturen/tijden en eenheidsbetekenis onveranderd, bronbewerking intact en labels uitsluitend bron.
- Eerste weergave van meer dan 30 synthetische MEP-items, drie talen, cache vol en parallelle identieke aanvragen: geen permanente blokkade of dubbele generatie.
- Gecontroleerde tijdelijke fout vóór generatie en onbekende fout na starten: alleen de eerste veilig herstelbaar, geen verzoekstorm.
- Echte gatewaytest met synthetische ingrediënten, uren, verboden en ambiguïteit; een geïnjecteerde fout wordt duidelijk als simulatie gerapporteerd, niet als echte providerstoring.
- Checklisttellingen en onafhankelijke afsluitafvinkingen alleen aftekenen nadat de PDF inhoudelijk is gecontroleerd.
