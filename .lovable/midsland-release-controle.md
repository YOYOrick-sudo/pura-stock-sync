# Midsland: aangeleverde vrijgave en lokale hertest

## Exacte bron
- Basis fc15f2ecefd3f2a4f87c500a9415b5869f1b8a0b.
- Gzip SHA-256 f93b924931648b50938dfcbee21d495b7c732bd29bf4f720bbcd058aac9c9398.
- Diff SHA-256 f16caab62fb380a5236c4b3c2eaeb7c17d80541d1b25be9628687f4fb514a534.
- De aangeleverde sleutelbestanden bevatten daadwerkelijk 2.928 sleutels (niet 2.849); beide vingerafdrukken kloppen exact.
- 255 diffpaden, uitsluitend src; schone fc15-bronkopie via git archive.
- Platform weigert git worktree en git apply; gewone patch --dry-run en patch pasten zonder afwijkingen op dezelfde basis.
- Alle appbronbestanden byte-identiek aan de gevalideerde boom. Tussenvertaling inclusief eigen midsland-namespace/hook verwijderd. Geen extra bronverbeteringen behouden.
- Alleen herhaalbare tests en dit verslag toegevoegd buiten src. Geen schema/data/secrets/beveiligingswijziging, deployment, acceptatie, publicatie of print.

## Hertest
- Taken Foodbar: 59 oorspronkelijke checks, eigen overdrachten/concepten, beheer, EN/ES, mobiele menu’s, Enter en knop: 0 fouten.
- Late dagelijkse/periodieke antwoorden beide richtingen: 0 fouten; oorspronkelijke eigen fixtures netjes opgeruimd, bestaande rijen behouden.
- West-takenproef: 0 fouten, Openen/Bediening/Keuken/overdrachtkop intact.
- Planning /personeel (manager/owner/admin): werkelijk keypad, fout geweigerd, normale geldige code, refresh blijft ontgrendeld; vier tabs echt aangeklikt, Nieuwe collega openen/annuleren, fictief woonhuis en fictieve collega via Bewerken/annuleren, in NL/EN/ES: 24 controles geslaagd. Alle Planning-fixtures uitsluitend afgevangen GET-antwoorden, geen opslag.
- Onderhoud /onderhoud: normaal ingelogd scherm, Nieuwe melding en formulier in NL/EN/ES geopend; geen opslag. Geen afzonderlijk keypad in deze bron.
- 32 routes in drie talen: 96 eerste schermen geopend, 0 runtimefouten. Dit bewijst niet elke detailactie of vertaling.
- West: 33 schermobservaties met opgeslagen NL/EN/ES; 22/22 EN/ES-waarnemingen tekstueel identiek aan NL. Overdracht - Bijzonderheden en 11 december · vrijdag intact. Niet opnieuw een aparte 275ecb1a-build gerenderd; de aangeleverde 54+9 onafhankelijke observaties zijn jullie bewijs, niet hier herhaald.
- 15 gerichte unit-tests geslaagd (incl. sleutelpariteit en locatieafscherming).
- Laatste automatische build/typecheck-signaal: build OK. Geen eigen projectbuild gestart omdat de platformcontrole deze uitvoert.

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

## Beperkingen voor onafhankelijke eindsuites
- Nieuwe hertest op deze boom heeft echte wifi-onderbreking, vijfminutentimer in browser, complete locatieovergangen, pixelpariteit en alle detail-/mutatiepaden niet integraal opnieuw uitgevoerd.
- Woonhuisdetail toont bij fictieve capaciteit nog de vaste suffix “2 personen” in ES; screenshot bevestigd. Aangeleverde bron blijft bewust ongemoeid, conform verzoek niet opnieuw zelf vertalen.
- Eerdere losse proefnamen voor Engelse onderhoudstitel en Spaanse Basisinfo faalden omdat de test verkeerde verwachtingen gebruikte; de correcte geleverde labels zijn Report an issue en Info básica. Hertests geslaagd.
- Eerste testsessie stond op het inlogscherm vanwege de bestaande aparte sessie-opslagsleutel; herstel alleen in testcontext, geen appwijziging.
- Geen bewijs voor een ander laatste audit-keypad dan het nu bevestigde Planning-pad ontvangen.
- git diff --check meldt één aangeleverde trailing whitespace in Auth.tsx; behouden voor exacte bronidentiteit.
- Bron bevat doelbewuste West-compatibiliteitswijzigingen tegenover fc15 (o.a. oude stickerlookup/RPC en taal-/datumweergave); geen eigen alternatief behouden. Geen fysieke print getest.

## Herhalen
Na lokale testlogin en rollen: E2E_USER_ID instellen; python3 tests/e2e/midsland_release.py tasks / race / west; python3 tests/e2e/midsland_pincode.py; python3 tests/e2e/midsland_routes.py. Alleen conceptbackend/eigen fixtures. PIN wordt alleen tijdens uitvoering uit bestaande bron gelezen en niet opgeslagen.

## Finale toegankelijkheidsaanlevering
Gzip f0406b4c83d71e5dc41e6517fa69f2ecb455ddb432beb181d42243a3339f0088; uitgepakt ff93431bdfe0ca44d877820e6b2a1b1f1945d202c335c25f98d54bd1f48798e0, beide exact gecontroleerd. Alleen dialog.tsx, sheet.tsx en nieuw dialog-close-label.tsx verschillen van de eerdere gevalideerde boom. Appbron volledig byte-identiek aan fc15+finale patch; geen andere bron verwijderd. Planning-keypad/detailproef 24 controles in NL/EN/ES herhaald met extra toegankelijkheidsassertie Sluiten/Close/Cerrar. West bij opgeslagen NL/EN/ES toont Close en sluit normaal (3 proeven). 15 unit-tests groen, automatische build OK. Verwachte finale src-tree 1b00cb0ecbff1cd49e3142c9877e8918b32ade8e, na commit gecontroleerd. De aangeleverde 63/114/54 onafhankelijke suites zijn niet allemaal opnieuw uitgevoerd. Geen publicatie/acceptatie.
