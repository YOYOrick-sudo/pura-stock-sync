# Vertaling door de hele app (NL / EN / ES)

## Doel
Eén druk op de taalknop vertaalt elk scherm dat een teamlid ziet. Nederlands blijft de voertaal: na 5 minuten zonder aanraken terug naar NL. Stickers en etiketten blijven altijd Nederlands.

## Omvang
Ongeveer 300 schermen en onderdelen. Vandaag vertaald: menu, Mise-en-place en Snel printen. Daarom in vier rondes, op volgorde van wie het het meest gebruikt:

1. Keuken (iPad): Recepten, Gerechten, Ingrediënten, Bestelbord, Koelwerkbank, Voorraad, Interne bestelling.
2. Bediening: Dashboard, Taken Bediening, Kassatelling, Onderhoud, Ideeënbus, Mijn-omgeving (rooster, inklokken, ruilen).
3. Beheer: Instellingen, Taken beheren, Templates, HR, Personeel, Kas-controle.
4. Gedeelde onderdelen: meldingen (toasts), foutmeldingen, lege staten, bevestigingsvensters, datums en getallen, inlogscherm.

Na elke ronde loop ik de schermen in de app zelf na in EN en ES, op iPad-formaat, voordat de volgende begint.

## Wat bewust Nederlands blijft
- Stickers, etiketten en printvoorbeeld.
- Wat het team zelf invoert: receptnamen, ingrediënten, taaknamen, notities, leveranciers. Taaknamen hebben al een eigen automatische Engelse vertaling; die blijft zoals hij is.
- Cijfers (alleen eigenaar) en het design system: pas als laatste, alleen als je dat wilt.

## Kwaliteit (enterprise-niveau)
- Eén vaste woordenlijst voor keukentermen (MEP, halffabricaat, batch, THT, koelcel), zodat elk scherm dezelfde woorden gebruikt.
- Een controle laat de bouw falen als een tekst in EN of ES ontbreekt.
- Een controle zoekt naar Nederlandse tekst die nog los in een scherm staat, zodat niets wordt vergeten.
- Datums, weekdagen en bedragen volgen de gekozen taal; tijdzone blijft Amsterdam.
- Lengte: Spaans is vaak langer, ik controleer dat knoppen en tabellen niet breken.

## Risico's in de praktijk
- Grote wijziging aan veel schermen: kans op een verkeerd geplaatste tekst. Elke ronde wordt los nagekeken; de werking (opslaan, printen, tellen) verandert niet.
- Teksten die als sleutel in de database staan (statussen, categorieën) blijven intern Nederlands; alleen de weergave wordt vertaald, zodat tellingen en filters niet breken.
- Nieuwe schermen moeten voortaan direct met vertaling gebouwd worden; dat leg ik vast als regel.

## Technisch
- react-i18next (al goedgekeurd), JSON per taal in src/i18n, opgesplitst per module (namespaces) zodat bestanden overzichtelijk blijven.
- Statuswaarden/categorieën vertalen via een mapping op weergaveniveau, nooit in de data.
- Toetsing: bestaande talen.test.ts uitbreiden met namespaces; nieuwe lint-test die harde NL-strings in JSX van vertaalde mappen signaleert.
- Datumformattering via src/i18n/datum.ts met date-fns locale.
