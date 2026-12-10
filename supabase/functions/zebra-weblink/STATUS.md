# zebra-weblink – testetiket Midsland

POST naar de functie, header `x-zebra-token: <ZEBRA_WEBLINK_TOKEN>`:
- `{"action":"request_test","request_id":"<uuid>"}` → 201 nieuw, 200 bestaand (zelfde id, print nooit opnieuw), 409 `andere_test_actief`
- `{"action":"test_status","request_id":"<uuid>"}` → 200 of 404 `{"status":"onbekend"}`

Statussen (verval 10 min na aanvraag):
| status | betekenis | eind? |
|---|---|---|
| aangevraagd | wacht op aangemelde printer | nee |
| kanaal_aangevraagd | raw-kanaal gevraagd aan printer | nee |
| verificatie | model + bedraad MAC via SGD controleren | nee |
| verzenden | etiket wordt verstuurd | nee |
| verzonden | vaste ZPL verstuurd (printer geeft geen printbevestiging) | ja |
| onzeker | verzendfout of verlopen tijdens verzenden; niet opnieuw | ja |
| geweigerd_identiteit | model of MAC wijkt af (`reden`) | ja |
| fout_verificatie | geen SGD-antwoord | ja |
| verlopen | binnen 10 min geen printer | ja |

Velden: status, aangevraagd_op, verloopt_op, bijgewerkt_op, model, model_ok, mac_ok, reden. Nooit MAC-waarde of token.
