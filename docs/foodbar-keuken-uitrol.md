# Uitrolmaatregelen Foodbar-keuken (los van het productierapport)

Volgorde bij acceptatie van het concept — niets hiervan is al uitgevoerd:

1. **Accepteren concept** → databasewijzigingen 0084–0090 draaien automatisch op productie.
   - 0088: kolommen + eerste keukenlijst-import. 0089: herhaalcontrole.
   - 0090: canonieke teksten/ID's uit `src/lib/keukenChecklists.json`, omzetting eerdere sleutels, dubbele uitvoering in dezelfde stap gecontroleerd (faalt als een tweede import iets wijzigt).
   - Een fase met een al actieve eigen Midsland-keukenlijst wordt overgeslagen (meldt "overgeslagen"); dan handmatig beslissen.
2. **Edge functies uitrollen uit hetzelfde releasepunt** (commit na acceptatie):
   `supabase--deploy_edge_functions {"function_names":["foodbar-keuken-vertalen","reset-daily-tasks"]}`
   - `reset-daily-tasks` moet mee, anders missen nieuwe dagtaken kop/kant/ES-velden.
3. **Publiceren website** pas na stap 1 en 2.
4. Opnieuw importeren (alleen indien nodig): als releaseactie `select public.importeer_midsland_keukenlijsten();` (niet vanuit de app; clientrechten ingetrokken).

Install/build: alleen `bun install --frozen-lockfile` met `bun.lock`. `@lovable.dev/ai-gateway` staat niet meer in root package.json; de edge functie gebruikt `npm:@lovable.dev/ai-gateway@0.2.1`. Draai `deno check` niet in de projectroot (Deno vult dan `node_modules` met een eigen `.deno`-layout, wat de Vite-typecheck breekt).
