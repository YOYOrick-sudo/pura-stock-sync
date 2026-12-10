# Recepten overzichtelijker maken

Dezelfde opbouw (categorieën links, lijst rechts), maar met minder ruis per regel. Dit is alleen een wijziging in hoe de lijst eruitziet: recepten, koppelingen en printen blijven gelijk.

## Wat er nu ruis geeft (gemeten in de data)
- 205 van de 612 recepten hebben geen ingrediënten. Dat zijn basisproducten zoals Amandelen, Abrikozen en Agave siroop, en ze staan tussen de echte recepten.
- 582 van de 612 recepten hebben een houdbaarheid van 3 dagen. De kolom THT toont dus bijna overal hetzelfde.
- De kolom Vestigingen toont bijna overal W én M, terwijl je bovenin al op een vestiging filtert.
- Als je een categorie kiest, staat dezelfde categorie op elke regel nog een keer.

## Voorstel
1. **Recepten en basisproducten scheiden.** Naast het zoekveld komt een keuze: "Recepten" (standaard) en "Basis". Zoeken vindt altijd beide.
2. **THT alleen tonen als het afwijkt.** Bij de standaard van 3 dagen blijft het vak leeg. Een afwijking zoals 1 d of 7 d valt daardoor juist op. In het recept zelf blijft THT altijd staan.
3. **Vestigingen alleen bij "Alle".** Kies je West of Midsland, dan verdwijnt die kolom. Managers zetten koppelingen dan via "Alle" of in het recept.
4. **Categoriekolom weg zodra je een categorie kiest.** Het icoontje blijft staan.
5. **Letterkopjes (A, B, C…) in de lijst,** die blijven staan tijdens het scrollen, zodat je op de iPad snel bij een naam komt.
6. **Rustigere regels:** de naam iets groter, het aantal ingrediënten als klein grijs getal en lege waarden zonder streepje.

## In de praktijk
- Op de keuken-iPad zie je direct de ±400 echte recepten in plaats van 612 regels.
- Niets verandert aan wat er in een recept staat of aan het printen.
- Risico: wie een basisproduct zoekt via de categorieën, moet eerst op "Basis" tikken. Daarom vindt zoeken altijd beide.

## Optionele ideeën (niet in deze stap)
- Er zijn ongeveer 83 dubbele namen (bijvoorbeeld "Appel schijfje half" twee keer). Een opschoonlijst voor managers kan later, met archiveren in plaats van verwijderen.

## Technisch
- Alleen `src/pages/kitchen/Recipes.tsx` (en de rijcomponent daarin); de filters rekenen op bestaande data (aantal ingrediënten, `tht_dagen`, koppelingen).
- Standaard-THT als constante 3; een test op de filter Recepten/Basis en op de regel "THT alleen bij afwijking".
- Design system: bestaande segmentbalk, ReceptRij, StatusLabel-regels; geen nieuwe kleuren.
