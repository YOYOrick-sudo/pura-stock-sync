# Midsland kandidaat: controleverslag

Basis: fc15f2ecefd3f2a4f87c500a9415b5869f1b8a0b. Definitieve SHA staat in het opleverbericht.

**Nog geen volledige publicatiekandidaat.** Route-openen is geen bewijs van volledige vertaling of alle mutaties.

## Per route
| Route | NL / EN / ES geopend | Runtimefouten | Dekking |
|---|---|---|---|
| /dashboard | nl, en, es | geen | Eerste scherm; details en writes niet integraal getest |
| /taken-bediening | nl, en, es | geen | Eerste scherm; details en writes niet integraal getest |
| /taken/admin | nl, en, es | geen | Eerste scherm; details en writes niet integraal getest |
| /taken/beheer?dept=keuken | nl, en, es | geen | Eerste scherm; details en writes niet integraal getest |
| /kassatelling | nl, en, es | geen | Eerste scherm; details en writes niet integraal getest |
| /voorraad | nl, en, es | geen | Eerste scherm; details en writes niet integraal getest |
| /voorraad/onderweg | nl, en, es | geen | Eerste scherm; details en writes niet integraal getest |
| /voorraad/stand | nl, en, es | geen | Eerste scherm; details en writes niet integraal getest |
| /settings | nl, en, es | geen | Eerste scherm; details en writes niet integraal getest |
| /settings/team | nl, en, es | geen | Eerste scherm; details en writes niet integraal getest |
| /settings/bronnen | nl, en, es | geen | Eerste scherm; details en writes niet integraal getest |
| /kas-controle | nl, en, es | geen | Eerste scherm; details en writes niet integraal getest |
| /cijfers | nl, en, es | geen | Eerste scherm; details en writes niet integraal getest |
| /kitchen/recipes | nl, en, es | geen | Eerste scherm; details en writes niet integraal getest |
| /kitchen/recipes/nieuw | nl, en, es | geen | Eerste scherm; details en writes niet integraal getest |
| /kitchen/ingredienten | nl, en, es | geen | Eerste scherm; details en writes niet integraal getest |
| /kitchen/gerechten | nl, en, es | geen | Eerste scherm; details en writes niet integraal getest |
| /kitchen/mep | nl, en, es | geen | Eerste scherm; details en writes niet integraal getest |
| /kitchen/mep/week | nl, en, es | geen | Eerste scherm; details en writes niet integraal getest |
| /kitchen/mep/oud | nl, en, es | geen | Eerste scherm; details en writes niet integraal getest |
| /kitchen/mep/beheer | nl, en, es | geen | Eerste scherm; details en writes niet integraal getest |
| /kitchen/bestelbord | nl, en, es | geen | Eerste scherm; details en writes niet integraal getest |
| /settings/mep | nl, en, es | geen | Eerste scherm; details en writes niet integraal getest |
| /settings/keten | nl, en, es | geen | Eerste scherm; details en writes niet integraal getest |
| /settings/koelwerkbank | nl, en, es | geen | Eerste scherm; details en writes niet integraal getest |
| /kitchen/snel-printen | nl, en, es | geen | Eerste scherm; details en writes niet integraal getest |
| /onderhoud | nl, en, es | geen | Eerste scherm; details en writes niet integraal getest |
| /hr | nl, en, es | geen | Eerste scherm; details en writes niet integraal getest |
| /hr/applicants/new | nl, en, es | geen | Eerste scherm; details en writes niet integraal getest |
| /hr/housing | nl, en, es | geen | Eerste scherm; details en writes niet integraal getest |
| /hr/housing/new | nl, en, es | geen | Eerste scherm; details en writes niet integraal getest |
| /personeel | nl, en, es | geen | Pincode en handelingen apart getest |

## Pincode
/personeel: normale ingelogde manager/owner/admin, titel Planning, extra keypad vóór tijdlijn/wonen/collega’s/beheer. Verkeerde invoer geweigerd, bestaande geautoriseerde invoer via echte toetsen geaccepteerd, tabs en Nieuw collega-venster geopend en geannuleerd, refresh blijft ontgrendeld: 15 controles geslaagd in NL/EN/ES. Geen pincode in testbestanden of verslag. Een nieuwe browsercontext begint opnieuw vergrendeld. Het auditbericht noemt geen route, dus identificatie als exact laatste auditpagina blijft onbevestigd. Onderhoud heeft in deze bron geen extra keypad.

## Taken en overdracht
Volledige bestaande Foodbar-proef: 59 checks geslaagd, Enter/Bevestigen, eigen afdelingen, periodiek, vaste keukenlijst, berichten/concept na refresh, EN/ES en mobiel. Raceproef beide richtingen dagelijkse/periodieke antwoorden: 0 fouten. Bestaande taken-/overdrachtcode byte-ongewijzigd tegenover fc15f2ec. Alle eigen fixtures opgeruimd; vooraf bestaande records behouden. Testsessie had twee locaties; eerste poging stond daardoor op West en faalde, daarna correct op Midsland herhaald.

## West
33 tekstvergelijkingen NL/EN/ES vóór/na: 0 verschillen. Baseline op fc15f2ec; bronverschillen met 974e8234 waren al Midsland-afgeschermde taak/overdrachtherstelpunten. Niet rechtstreeks een aparte gerenderde 974e8234-build gebruikt; pixelvergelijking, alle West-handelingen, locatieovergangen en mobiel/no-location vergelijking nog niet volledig bewezen.

## Blokkades / nog ongetest
- Sommige dynamische zinnen en vaste waarden uit helpers zijn nog Nederlands, onder meer kassalade-aanvuladvies en voorraad/rapport-datumhelpers. Volledige taaldekking is dus niet bereikt.
- Niet alle rolcombinaties, detailvensters, foutpaden en opgeslagen handelingen per route bekeken.
- Werkelijke offline-overdracht, vijfminutentimer in browser, complete locatieovergangen en finale pixelvergelijking nog niet herhaald in deze versie. Unit-test van de timer slaagt.
- Printcode is niet gewijzigd; geen fysieke print of bestelling uitgevoerd. Finale vergelijking van etiketvoorbeeld ontbreekt.
- De brede revisie fcc558f7 was niet beschikbaar; oorspronkelijke plan en bron/locale-inspectie gebruikt.

## Technische signalen
Automatische build/typecheck: laatste signaal build OK. 15 gerichte unit-tests geslaagd. Geen handmatige projectbuild vanwege platforminstructie. Geen schemawijzigingen, deployments, acceptatie, publicatie of externe writes. Nieuwe letterlijke Midsland-namespace is presentatie-only; globale taalkeuze niet geforceerd.
