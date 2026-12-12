// Genereert db/releases/midsland-keukenlijsten-canoniek.sql uit src/lib/keukenChecklists.json (deterministisch).
// Run: bun scripts/genereer-keukenlijsten-sql.ts
import { writeFileSync, readFileSync } from 'node:fs';
import { keukenPdfRijen } from '../src/lib/keukenPdfLijsten';
const q = (v: string | number | null) => v === null ? 'NULL' : typeof v === 'number' ? String(v) : `'${v.replace(/'/g, "''")}'`;
const rijen = keukenPdfRijen().map(r => `(${[r.bron_sleutel, r.ouder_sleutel, r.fase, r.kant, r.kop, r.kop_en, r.kop_es, r.title, r.title_en, r.title_es, r.description, r.description_en, r.description_es, r.markering, r.sort_order].map(q).join(',')})`).join(',\n      ');
const kol = 'bron_sleutel, ouder_sleutel, fase, kant, kop, kop_en, kop_es, title, title_en, title_es, description, description_en, description_es, markering, sort_order';
// Eerdere release-sleutels (0088) → canonieke ID's; volgorde en NL-tekst zijn 1-op-1 gecontroleerd.
const oud: [string, string][] = JSON.parse(readFileSync('scripts/keukenlijsten-oude-sleutels.json', 'utf8'));
const map = oud.map(([a, b]) => `(${q(a)},${q(b)})`).join(',');
const sql = `-- GEGENEREERD door scripts/genereer-keukenlijsten-sql.ts — niet met de hand wijzigen.
CREATE OR REPLACE FUNCTION public.importeer_midsland_keukenlijsten() RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $f$
DECLARE uitkomst jsonb := '{}'::jsonb; f text; aantal integer; omgezet integer;
BEGIN
  IF auth.uid() IS NOT NULL THEN RAISE EXCEPTION 'Alleen als releaseactie uit te voeren'; END IF;
  CREATE TEMP TABLE IF NOT EXISTS _keuken_bron (${kol.split(', ').map(c => c + (c === 'sort_order' ? ' integer' : ' text')).join(', ')}) ON COMMIT DROP;
  TRUNCATE _keuken_bron;
  INSERT INTO _keuken_bron (${kol}) VALUES
      ${rijen};
  -- Eerdere sleutels omzetten naar de canonieke ID's; afvinkstatus en taak-ID's blijven ongemoeid.
  CREATE TEMP TABLE IF NOT EXISTS _keuken_oud (oud text, nieuw text) ON COMMIT DROP;
  TRUNCATE _keuken_oud;
  INSERT INTO _keuken_oud VALUES ${map};
  UPDATE foh_tasks t SET bron_sleutel = o.nieuw FROM _keuken_oud o WHERE t.location='Midsland' AND t.bron_sleutel = o.oud;
  UPDATE foh_tasks t SET ouder_sleutel = o.nieuw FROM _keuken_oud o WHERE t.location='Midsland' AND t.ouder_sleutel = o.oud;
  UPDATE foh_daily_templates t SET bron_sleutel = o.nieuw FROM _keuken_oud o WHERE t.location='Midsland' AND t.bron_sleutel = o.oud;
  -- Canonieke teksten op de bestaande pdf-sjablonen; de sync-trigger past alleen niet-afgevinkte taken van vandaag aan.
  UPDATE foh_daily_templates t SET ouder_sleutel=b.ouder_sleutel, kant=b.kant, kop=b.kop, kop_en=b.kop_en, kop_es=b.kop_es,
    title=b.title, title_en=b.title_en, title_es=b.title_es, description=b.description, description_en=b.description_en,
    description_es=b.description_es, markering=b.markering, sort_order=b.sort_order
  FROM _keuken_bron b WHERE t.location='Midsland' AND t.bron_sleutel=b.bron_sleutel
    AND (t.ouder_sleutel, t.kant, t.kop, t.kop_en, t.kop_es, t.title, t.title_en, t.title_es, t.description, t.description_en, t.description_es, t.markering, t.sort_order)
      IS DISTINCT FROM (b.ouder_sleutel, b.kant, b.kop, b.kop_en, b.kop_es, b.title, b.title_en, b.title_es, b.description, b.description_en, b.description_es, b.markering, b.sort_order);
  GET DIAGNOSTICS omgezet = ROW_COUNT;
  uitkomst := jsonb_build_object('bijgewerkt', omgezet);
  FOREACH f IN ARRAY ARRAY['open','tussen','sluit'] LOOP
    IF EXISTS (SELECT 1 FROM foh_daily_templates WHERE location='Midsland' AND department='keuken' AND phase=f AND is_active AND bron_sleutel IS NULL) THEN
      uitkomst := uitkomst || jsonb_build_object(f, 'overgeslagen: er is al een actieve eigen keukenlijst');
      CONTINUE;
    END IF;
    INSERT INTO foh_daily_templates (location, phase, title, title_en, title_es, description, description_en, description_es,
      kop, kop_en, kop_es, kant, markering, bron_sleutel, ouder_sleutel, sort_order, priority, category, repeat_type, template_name, is_active, department)
    SELECT 'Midsland', b.fase, b.title, b.title_en, b.title_es, b.description, b.description_en, b.description_es,
      b.kop, b.kop_en, b.kop_es, b.kant, b.markering, b.bron_sleutel, b.ouder_sleutel, b.sort_order, 2, 'Keuken', 'daily', 'Keukenlijst', true, 'keuken'
    FROM _keuken_bron b WHERE b.fase = f ORDER BY b.sort_order
    ON CONFLICT (location, bron_sleutel) WHERE bron_sleutel IS NOT NULL DO NOTHING;
    GET DIAGNOSTICS aantal = ROW_COUNT;
    uitkomst := uitkomst || jsonb_build_object(f, aantal);
  END LOOP;
  RETURN uitkomst;
END $f$;
REVOKE ALL ON FUNCTION public.importeer_midsland_keukenlijsten() FROM PUBLIC, anon, authenticated;
DO $$ DECLARE eerste jsonb := public.importeer_midsland_keukenlijsten(); tweede jsonb := public.importeer_midsland_keukenlijsten(); k text; BEGIN
  RAISE NOTICE 'keukenlijsten eerste %, tweede %', eerste, tweede;
  IF (tweede->>'bijgewerkt')::int > 0 THEN RAISE EXCEPTION 'Tweede import wijzigde nog % sjablonen', tweede->>'bijgewerkt'; END IF;
  FOR k IN SELECT unnest(ARRAY['open','tussen','sluit']) LOOP
    IF jsonb_typeof(tweede->k)='number' AND (tweede->>k)::int > 0 THEN RAISE EXCEPTION 'Tweede import voegde % rijen toe voor %', tweede->>k, k; END IF;
  END LOOP;
END $$;
`;
writeFileSync('db/releases/midsland-keukenlijsten-canoniek.sql', sql);
console.log('ok', keukenPdfRijen().length);
