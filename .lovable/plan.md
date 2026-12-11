# Controle en herstel na de vier wijzigingen

## Wat al gecontroleerd is (alleen gelezen)
- Stickerlijst: 503 producten bij West, Midsland leeg. Lezen en wijzigen kan alleen voor de eigen vestiging (eigenaar ziet beide).
- Personen: Kevin en Ina gearchiveerd, Alison, Sare en Michelle actief bij Midsland.
- Automatische tests: 17 van 17 geslaagd (inklappen, taalterugval, stickers altijd Nederlands, sticker-retry, menu), designregels 4 van 4.
- Er is geen bouwfout gemeld.

## Gevonden gebrek
1. Een teamlid van de ene vestiging kan via de achterkant nog een stickerproduct aanmaken met de andere vestiging erop. De app doet dat zelf niet, maar de beveiliging hoort het te blokkeren.

## Wat ik ga doen
1. Regel voor toevoegen aanscherpen: alleen voor de eigen vestiging (of eigenaar).
2. In de preview op tabletformaat de schermen doorlopen: MEP (eigen lijst bovenaan, aanvragenblok in- en uitklappen), taalknop NL/EN/ES onderin de sidebar en terugval, Snel printen met recepten erbij. Zonder echte prints en zonder testregels in de echte tabellen.
3. Wat niet in de preview kan (inloggen met het keukenaccount, echt printen op Midsland) zet ik op een korte lijst voor jou om op de iPad te testen.

## Technisch
- Migratie: `authenticated_insert_sticker_producten` WITH CHECK `is_actief_teamlid() AND (heeft_vestiging(auth.uid(), vestiging) OR owner/admin)`.
- Browsercheck via Playwright; schermen achter login kunnen in de sandbox mogelijk niet geopend worden, dat meld ik dan eerlijk.
