# Licht/donker volgt de iPad

## Wat er nu mis is
De stand "Automatisch" kijkt alleen naar de klok: donker van 21:00 tot 07:00. De instelling van de iPad zelf (Licht, Donker of Automatisch in Instellingen → Beeldscherm) wordt genegeerd. Daarom verandert de app niet mee als de iPad wisselt.

## Wat er verandert
- "Automatisch" in de app volgt voortaan de iPad: staat de iPad donker, dan is de app donker; wisselt de iPad (bijvoorbeeld bij zonsondergang), dan wisselt de app direct mee, zonder herladen.
- De vaste klok van 21:00–07:00 vervalt. Wil je het tijdschema, zet dan op de iPad Beeldscherm → Automatisch met een eigen schema.
- De handmatige keuzes Licht en Donker in de app blijven werken en gaan vóór de iPad.
- Geldt voor alle apparaten: telefoon, laptop en iPad volgen elk hun eigen instelling.

## In de praktijk
- Elke iPad in de keuken moet zelf goed staan; staat er één op "Licht", dan blijft die licht.
- Tablets die al op Licht of Donker in de app staan, blijven zo. Ik controleer of de keuken-iPads op Automatisch staan.

## Technisch
- ThemeContext: in auto-modus `matchMedia('(prefers-color-scheme: dark)')` met change-listener i.p.v. isNachtUur-interval.
- src/lib/nachtmodus.ts en de bijbehorende test opruimen; AGENTS-regel over Amsterdam-uur en het geheugen over 21:00–07:00 vervangen.
- Test: auto volgt een gemockte matchMedia en reageert op een wisseling.
