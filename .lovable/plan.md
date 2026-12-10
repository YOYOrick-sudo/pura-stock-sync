# Recepten zichtbaar maken voor Foodbar (Midsland)

## Oorzaak
Recepten staat voor Midsland wel in de menulijst, maar een extra filter laat voor Midsland in de keukengroep alleen Mise-en-place, Gerechten en (met vlag) Bestelbord door. Daardoor valt Recepten weg. De recepten zelf zijn al aan Midsland gekoppeld.

## Wijziging
- Recepten toevoegen aan de toegestane keukenitems voor Midsland, zodat het in de zijbalk en in "Meer" op de telefoon verschijnt.
- Stickers en de rest blijven zoals ze zijn.
- Test bijwerken/toevoegen: Midsland toont Recepten.

## Online zetten
Na de wijziging publiceren. Let op: dan gaan ook alle eerdere ongepubliceerde wijzigingen live (o.a. nieuwe mobiele navigatie en aangepast Bestelbord).

## Technisch
`src/hooks/useNavigatieItems.ts`: `midslandKeukenUrls` krijgt `'/kitchen/recipes'`.
