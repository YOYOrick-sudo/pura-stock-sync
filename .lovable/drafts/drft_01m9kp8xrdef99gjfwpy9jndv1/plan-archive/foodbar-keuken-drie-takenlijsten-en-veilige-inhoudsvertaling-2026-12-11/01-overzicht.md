# Foodbar-keuken: drie takenlijsten en veilige inhoudsvertaling

## Bevestigde uitgangssituatie
De laatst gepubliceerde release is **2926b254ebe1c13b0784d258f27c8cadddcaf3a6**, gepubliceerd op 11 december 2026 om 23:05:37 UTC. De huidige werkversie en `origin/main` staan op precies die commit; er zijn geen lokale wijzigingen. Het bestaande AI-geheim is aanwezig. Er wordt niets gepubliceerd en niets geprint.

Dit is een wijziging van **logica, gegevens, servermachtigingen en een edgefunctie**, niet alleen van presentatie. Bouwen start na goedkeuring van dit plan.

## 1. Taken: precies Openen / Tussen / Sluiten
Alleen bij **Midsland + apparaatinstelling Keuken**:
- Normaal Vandaag, historie, wisselen en automatische fasekeuze gebruiken uitsluitend `open`, `tussen`, `sluit`, met labels **Openen, Tussen, Sluiten**.
- Borrel en Periodiek zijn niet zichtbaar, selecteerbaar of actief. Een eerder geselecteerde verborgen fase wordt onmiddellijk vervangen door een geldige fase; hetzelfde geldt bij wisselen naar Keuken.
- Het toepasselijke lijstbeheer en toevoegen/bewerken gebruiken dezelfde toegestane fases. Ook een rechtstreekse verwijzing naar een verborgen fase wordt afgevangen.
- Bestaande taken/templates blijven bewaard. Geen archivering of verwijdering als gevolg van deze wijziging.
- Midsland-bediening en West houden exact hun huidige fases, selectie, historie en beheer. De eigen keukenoverdracht op Dashboard blijft behouden.

## 2. Automatische vertaling van echte keukeninhoud
Bij de Midsland-keuken-MEP en keukenoverdracht wordt opgeslagen inhoud automatisch weergegeven in de actieve taal NL/EN/ES, ongeacht de oorspronkelijke taal. Dus ook **Spaans ingevoerd → Nederlands weergegeven**. Niet alleen vaste schermlabels.

De afdekking omvat de daadwerkelijk getoonde planning-/taak-/gerecht-/onderdeeltekst, instructies, opmerkingen en recepttekst in deze MEP-flow, plus bestaande en nieuwe keukenoverdracht. Keukeninhoud wordt als één contextpakket per relevant item beoordeeld, zodat afkortingen, typefouten en horecajargon niet los van de instructie worden geraden.

- Origineel blijft altijd beschikbaar. Onzekerheden krijgen een herkenbare melding en het oorspronkelijke fragment.
- Bij bewerken verschijnt uitsluitend de bron; vertaling wordt nooit teruggeschreven als originele tekst. Nieuwe ES-notities blijven ES opgeslagen.
- Hoeveelheden, eenheden, temperaturen, tijden, productnamen, opmaak, allergenen, ontkenningen en veiligheidsinstructies moeten behouden blijven. Een onveilige of niet-valide vertaling wordt niet getoond: de bron blijft staan.
- Geen vertaling tijdens typen of van niet-opgeslagen concepten. Alleen opgeslagen inhoud wordt automatisch vertaald.
- Geen AI-aanroepen vanuit Midsland-bediening, West, stickers of etiketten. De stickerinhoud blijft altijd Nederlands.

## 3. Betrouwbaarheid, toegang en kosten
Een afzonderlijke keukenvertaalfunctie gebruikt de bestaande Lovable AI-voorziening, via het voorgeschreven SDK-pakket; geen nieuw betaald contract. De bestaande algemene taakvertaalfunctie wordt niet veranderd.

De server controleert de ingelogde gebruiker, diens bestaande locatierechten en de toegankelijke Midsland-bron. De apparaatinstelling is een presentatiekeuze, **geen bewijs van fysieke iPad-identiteit**: door het gedeelde account kan de server keuken en bediening niet als aparte personen herkennen. Een cliëntgestuurde afdeling is daarom nooit de enige machtiging.

Alleen noodzakelijke tekst en vertaalcontext gaan naar het model, geen personeelsgegevens of complete records. Cache en gelijktijdige aanvraagclaims worden server-side gescheiden op locatie, afdeling, broninhoud, doeltaal en promptversie. Identieke aanvragen delen één resultaat; gewijzigde tekst krijgt een nieuwe sleutel. Begrensde invoer, aanvraagfrequentie en cacheduur voorkomen onbeperkte groei/kosten. Geen automatische herhaling van een onzekere modelaanroep.

Bij wisselen van taal/afdeling kan een oud antwoord nooit in de nieuwe weergave terechtkomen. Offline of bij storing blijft de bron zichtbaar, met behoud van eventuele niet-opgeslagen invoer. De 5-minuten-terugval naar Nederlands blijft werken.
