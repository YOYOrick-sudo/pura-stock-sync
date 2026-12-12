# Productierapport Foodbar-keuken (concept, vóór acceptatie)

## Inhoud
- Vaste keukenlijsten Midsland: 147 canonieke regels (32 Openen, 33 Tussen, 41 warm, 41 koud; 27 subtaken, 9 sterren), NL/EN/ES uit `keukenChecklists.json`, stabiele ID's (`open-001` …), zoet-notitie bij `open-029`.
- Weergave: Sluiten in blokken Warme/Koude kant; subtaken los afvinkbaar; taal volgt globale taal (oude lokale `foh-list-language` genegeerd, lijstknop verborgen op keuken-iPad); geen AI voor vaste lijsten.
- Dashboard "Openstaande taken keuken" telt alleen open/tussen/sluit.
- MEP: vertaalde planning-notities naast ongewijzigde persoonsnaam; vertaalde handelingskop; labels Iedereen/Geen handeling/Te laat in NL/EN/ES; vertaalde receptopties, handelingen, methodes en interne West-regels/-aanvragen/-artikelen (edge functie leest elk type caller-scoped, alleen Midsland).
- Vertaalcontrole: extra beperkingencheck per instructie (allergenen, ontkenningen, sporen, min/max) bovenop de frasecontrole; plantdranken (kokos-/sojamelk) geen zuivel.
- Taakdetail MEP (West/Midsland): geen invoerfocus bij openen, focus terug op taakrij bij sluiten.

## Bewust niet overgenomen uit acceptatiecorrecties.zip
- `cache-claim-update.sql` / `gateway-retry.patch`: gebaseerd op oudere claim (keuken-v3). De huidige claim_v3 (0085) dekt hetzelfde: veilig herstel alleen bij `not_started` + tijdelijke code, max 2 pogingen, wachttijd, geen vervanging van onzekere aanroepen, kostenbudget per uur/dag.
- Duur-/eenheidsvertaling via tokens (`toonEenheid`): huidige versie maskeert alleen getallen; "2 uur → 2 hours / 2 horas" door het model met eenheidscontrole (eerder live bevestigd).

## Tests (dit concept)
Zie `docs/foodbar-keuken-release.md` en de laatste QA-run in deze sectie (bijgewerkt na de run).
