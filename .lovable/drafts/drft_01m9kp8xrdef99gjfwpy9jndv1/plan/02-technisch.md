# Technische details

## Datamodel (aanvullend, kan terug)
Nieuwe kolommen die leeg mogen zijn, op `foh_daily_templates` en `foh_tasks`:
- `title_es`, `description_es`: Spaanse vaste tekst
- `kop`, `kop_en`, `kop_es`: origineel subkopje (bijv. "Bain-marie & stoomapparaat")
- `kant` (`warm` | `koud` | null): blok binnen Sluiten
- `parent_template_id` / `parent_task_id`: subtaak hoort bij hoofdtaak
- `markering` (`ster` | null)
- `bron_sleutel` (tekst, uniek per locatie): vaste importsleutel, bijv. `mid-keuken-sluit-warm-12-2`

Zo blijven bestaande rijen en West ongemoeid, want alles is null voor oud werk.

## Aanmaak
- `reset-daily-tasks`, `create_task_from_new_template` en `sync_today_task_from_template` nemen de nieuwe kolommen mee. Ze koppelen `parent_task_id` aan via de template-relatie, en dat gaat in twee stappen zodat de bestaande unieke index (`template_id, due_date`) dubbele aanmaak blijft voorkomen.
- `sync_today` past alleen tekstvelden aan van taken die nog niet zijn afgevinkt.

## Weergave
- `FohTasks` (alleen Midsland + keukenmodus): gegroepeerd op `kop`, in Sluiten eerst op `kant`. Subtaken springen in onder de hoofdtaak, sterren krijgen een ster-icoon. Volgorde = `sort_order` (stappen van 10, subtaken parent+1..9).
- Taal: `useFoodbarTekst` breidt uit met `_es`, met terugval op NL. Er komen geen AI-calls voor deze lijsten, en vinkjes horen bij het taak-ID.
- Beheer (TakenAdmin/TakenBeheer): toont kop, kant en subtaken van Midsland-keuken alleen-lezen-veilig, zodat er niets wegvalt bij opslaan.

## Releaseactie (komt echt in productie)
Een migratie met een idempotente functie `importeer_midsland_keukenlijsten()` (alleen owner/service). Die voegt de 147 sjablonen toe met `ON CONFLICT (location, bron_sleutel) DO NOTHING`, stopt per fase als er al een andere actieve Midsland-keukenlijst is, en geeft per fase terug hoeveel er zijn toegevoegd of overgeslagen. Bij accepteren draait de migratie automatisch één keer. Opnieuw aanroepen kan via beheer ("Keukenlijsten bijwerken", achter de beheercode) en is veilig.

## Tests
- Vitest: aantallen per document/subkop tegen een vaste bronlijst (32/33/41/41, 27 sub, 9 ★), en dat NL/EN/ES dezelfde sleutels en dezelfde getallen/°/%/tijden/ontkenningen bevatten.
- SQL: import 2× → tweede keer 0 toegevoegd; bestaande afgevinkte taak blijft; West/bediening 0 nieuwe rijen.
- Browser (iPad 820×1180): vandaag en morgen, alle drie fases, Warme/Koude kant, subtaak afvinken, taal NL→EN→ES met behoud van vinkjes, opnieuw openen, historie, Midsland bediening en West ongewijzigd.
