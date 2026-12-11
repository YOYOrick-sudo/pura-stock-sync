# Plan: MEP-volgorde, keukenpersonen, vertaalknop en eigen stickerlijst per vestiging

## 1. MEP: eigen lijst bovenaan, blok "Voor West" ingeklapt
Op dit moment staat het blok "Voor West" (aanvragen van West) boven de eigen MEP van de dag.
- De eigen MEP van de dag komt altijd bovenaan. "Voor West" staat eronder.
- "Voor West" is standaard ingeklapt: je ziet alleen de kop met de teller.
- Komt er een nieuwe aanvraag binnen (automatisch of via de live-update), dan klapt het blok vanzelf open. De kop krijgt dan een groene stip.
- Je kunt het blok altijd zelf open- en dichtklappen met een tik op de kop van 44px. Die keuze geldt per tablet.
- Zijn er geen open aanvragen, dan blijft het blok ingeklapt met teller 0.
- Dit werkt hetzelfde voor het aanvragenblok aan de kant van West.

## 2. Personen in de keuken (Midsland)
- Kevin en Ina worden gearchiveerd, niet verwijderd. Zo blijven hun oude afgeronde taken leesbaar.
- Alison, Sare en Michelle worden toegevoegd bij Midsland. Ze verschijnen meteen onder "Per persoon" en in de keuze bij het toewijzen.
- Dit is alleen een wijziging in de gegevens, zonder schermwijziging.
- Aanname: "Sare" is zo gespeld en alle drie werken in Midsland.

## 3. Vertalen met één knop (bibliotheek goedgekeurd; bouwen per module)
Wat er nu is: alleen de taken van Bediening hebben een Engelse versie, gevuld door automatisch vertalen. Verder staat alle tekst in de app vast in het Nederlands, verspreid over honderden schermen.

Advies, in drie stappen:
1. **Een taalknop NL / EN / ES onderin de sidebar**, naast de knoppen voor licht en donker. Nederlands is altijd de voertaal: na 5 minuten zonder aanraken springt het apparaat vanzelf terug naar Nederlands. Zo staat een gedeelde tablet nooit lang in een andere taal.
2. **Vaste schermteksten** (knoppen, koppen, meldingen) gaan naar één woordenlijst Nederlands/Engels/Spaans. Daarvoor komt de vertaalbibliotheek react-i18next, waarvoor je akkoord hebt gegeven. Het werk gebeurt per module, te beginnen met de keuken (MEP, stickers, recepten), daarna Bediening, enzovoort.
3. **Ingevoerde inhoud** (namen van recepten, halffabricaten en gerechten) wordt automatisch vertaald en opgeslagen. Dat gebeurt op dezelfde manier als nu bij de taken: wat je zelf in het Engels typt, wordt nooit overschreven.

Vaste regels:
- **Stickers altijd in het Nederlands:** het etiket gebruikt altijd de Nederlandse naam en Nederlandse woorden, wat de taalknop ook aangeeft. Een test bewaakt dit.
- Allergenen blijven in het Nederlands op officiële plekken, zoals de allergenenlijst.

Risico's:
- Een grote klus, die per module gebeurt.
- Halfvertaalde schermen tijdens de overgang, want ontbrekende woorden vallen terug op het Nederlands.
- Nieuwe schermen moeten voortaan altijd via de woordenlijst.
- Automatische vertaling kan vaktermen verkeerd vertalen; je kunt die aanpassen.

## 4. Onderzoek en voorstel: stickerproducten per vestiging
Wat er nu is: één gedeelde lijst van 503 stickerproducten zonder vestiging. Beide locaties zien en tellen dezelfde suggesties. Recepten en gerechten zijn al op beide locaties vindbaar en blijven gedeeld.

Voorstel:
- Elk stickerproduct krijgt een vestiging.
- De bestaande 503 worden toegewezen aan West, waar ze vandaan komen. Midsland begint met een lege lijst die zich vult zodra er geprint wordt.
- Snel printen en de suggesties tonen alleen producten van de actieve vestiging. "Vaak geprint" telt ook per vestiging.
- Een product met dezelfde naam mag op beide locaties bestaan, met een eigen houdbaarheid en eigen type.
- Recepten en halffabricaten zijn gedeeld en blijven op beide locaties printbaar. Bij MEP afronden gebeurt dat al. In Snel printen komen ze nu ook in de zoeklijst, naast de eigen stickerproducten van de vestiging. Op dit moment zoekt Snel printen alleen in de losse stickerlijst.
- Recepten en gerechten blijven overal zoekbaar, zoals nu.
- Printroute en etiketlay-out veranderen niet.

## Technische details
- MEP: in `MepDag.tsx` de volgorde omdraaien. `MepVoorWestV2Kaart` en `MepVoorWest` worden inklapbaar via een `open`-state: standaard dicht, `useEffect` opent bij een stijging van het aantal `nieuw` en open. De handmatige keuze wordt opgeslagen in localStorage per vestiging.
- Personen: `foh_employees` update `archived=true` voor Kevin en Ina (Midsland), plus een insert van de 3 namen. Dit gebeurt via run_sql na akkoord. Zonder TEST-namen, want het zijn echte gegevens.
- Stickers: een additieve migratie `sticker_producten.vestiging text` met backfill `'West'`, daarna NOT NULL en default. Unieke sleutel (vestiging, lower(naam)). RLS beperkt tot `heeft_vestiging`. `sticker_producten_bump` krijgt een parameter voor de vestiging, via een nieuwe versie met behoud van de oude. In `useStickerProducten.ts` filter je de query's op de actieve vestiging en neem je de vestiging op in de queryKey. De zoeklijst in `StickerProductCombobox` vult aan met `recipes` (actief via `recept_locaties` voor de vestiging). Kies je een recept, dan wordt bij de eerste print een stickerproduct voor die vestiging aangemaakt met de receptnaam. Let op de gotcha: de wachtrijkeuze en de retry-logica blijven onaangeroerd.
- Vertaling: react-i18next + i18next. De taal en het tijdstip van de laatste aanraking worden per apparaat opgeslagen. Na 5 minuten zonder `pointerdown` of `keydown` zet een timer de taal terug op `nl`. Eerste levering: taalknop + keukenmodules, daarna module voor module. Een test borgt dat `buildStickerZpl` nooit van de taal afhangt.

## Optionele ideeën
- De Engelse receptnamen ook tonen in de zoekfunctie.
