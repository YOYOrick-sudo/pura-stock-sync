// Genereert db/releases/midsland-keukenlijsten.sql uit src/lib/keukenPdfLijsten.ts (deterministisch). Run: bun scripts/genereer-keukenlijsten-sql.ts
import { writeFileSync } from 'node:fs';
import { keukenPdfRijen } from '../src/lib/keukenPdfLijsten';
const q = (v: string | number | null) => v === null ? 'NULL' : typeof v === 'number' ? String(v) : `'${v.replace(/'/g, "''")}'`;
const rijen = keukenPdfRijen().map(r => `(${[r.bron_sleutel, r.ouder_sleutel, r.fase, r.kant, r.kop, r.kop_en, r.kop_es, r.title, r.title_en, r.title_es, r.description, r.description_en, r.description_es, r.markering, r.sort_order].map(q).join(',')})`).join(',\n      ');
const kolommen = `
ALTER TABLE public.foh_daily_templates
  ADD COLUMN IF NOT EXISTS title_es text, ADD COLUMN IF NOT EXISTS description_es text,
  ADD COLUMN IF NOT EXISTS kop text, ADD COLUMN IF NOT EXISTS kop_en text, ADD COLUMN IF NOT EXISTS kop_es text,
  ADD COLUMN IF NOT EXISTS kant text, ADD COLUMN IF NOT EXISTS markering text,
  ADD COLUMN IF NOT EXISTS bron_sleutel text, ADD COLUMN IF NOT EXISTS ouder_sleutel text;
ALTER TABLE public.foh_tasks
  ADD COLUMN IF NOT EXISTS title_es text, ADD COLUMN IF NOT EXISTS description_es text,
  ADD COLUMN IF NOT EXISTS kop text, ADD COLUMN IF NOT EXISTS kop_en text, ADD COLUMN IF NOT EXISTS kop_es text,
  ADD COLUMN IF NOT EXISTS kant text, ADD COLUMN IF NOT EXISTS markering text,
  ADD COLUMN IF NOT EXISTS bron_sleutel text, ADD COLUMN IF NOT EXISTS ouder_sleutel text;
DO $c$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='foh_daily_templates_kant_check') THEN
    ALTER TABLE public.foh_daily_templates ADD CONSTRAINT foh_daily_templates_kant_check CHECK (kant IS NULL OR kant IN ('warm','koud'));
    ALTER TABLE public.foh_daily_templates ADD CONSTRAINT foh_daily_templates_markering_check CHECK (markering IS NULL OR markering = 'ster');
    ALTER TABLE public.foh_tasks ADD CONSTRAINT foh_tasks_kant_check CHECK (kant IS NULL OR kant IN ('warm','koud'));
    ALTER TABLE public.foh_tasks ADD CONSTRAINT foh_tasks_markering_check CHECK (markering IS NULL OR markering = 'ster');
  END IF;
END $c$;
CREATE UNIQUE INDEX IF NOT EXISTS foh_daily_templates_bron_sleutel_uniek ON public.foh_daily_templates (location, bron_sleutel) WHERE bron_sleutel IS NOT NULL;
COMMENT ON COLUMN public.foh_daily_templates.bron_sleutel IS 'Vaste importsleutel van de Midsland-keukenlijsten (pdf); maakt de import herhaalbaar.';

CREATE OR REPLACE FUNCTION public.create_task_from_new_template() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $f$
DECLARE current_dow integer;
BEGIN
  IF NEW.is_active = true THEN
    IF NEW.repeat_type = 'weekly' AND NEW.day_of_week IS NOT NULL THEN
      current_dow := EXTRACT(DOW FROM (NOW() AT TIME ZONE 'Europe/Amsterdam'));
      IF current_dow != NEW.day_of_week THEN RETURN NEW; END IF;
    END IF;
    INSERT INTO foh_tasks (location, title, due_date, priority, category, phase, template_id, estimated_minutes, sort_order, description, department,
      title_en, description_en, title_es, description_es, kop, kop_en, kop_es, kant, markering, bron_sleutel, ouder_sleutel)
    VALUES (NEW.location, NEW.title, (NOW() AT TIME ZONE 'Europe/Amsterdam')::date, NEW.priority, NEW.category, NEW.phase,
      NEW.id, NEW.estimated_minutes, NEW.sort_order, NEW.description, COALESCE(NEW.department, 'voorkant'),
      NEW.title_en, NEW.description_en, NEW.title_es, NEW.description_es, NEW.kop, NEW.kop_en, NEW.kop_es, NEW.kant, NEW.markering, NEW.bron_sleutel, NEW.ouder_sleutel)
    ON CONFLICT DO NOTHING;
  END IF;
  RETURN NEW;
END $f$;

CREATE OR REPLACE FUNCTION public.sync_today_task_from_template() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $f$
DECLARE
  vandaag date := (NOW() AT TIME ZONE 'Europe/Amsterdam')::date;
  dow integer := EXTRACT(DOW FROM (NOW() AT TIME ZONE 'Europe/Amsterdam'));
  hoort_vandaag boolean;
BEGIN
  hoort_vandaag := NEW.is_active = true AND NOT (NEW.repeat_type = 'weekly' AND NEW.day_of_week IS NOT NULL AND NEW.day_of_week <> dow);
  IF NOT hoort_vandaag THEN
    UPDATE foh_tasks SET archived = true WHERE template_id = NEW.id AND due_date = vandaag AND completed = false AND COALESCE(archived,false) = false;
    RETURN NEW;
  END IF;
  UPDATE foh_tasks SET
    location = NEW.location, title = NEW.title, priority = NEW.priority, category = NEW.category, phase = NEW.phase,
    estimated_minutes = NEW.estimated_minutes, sort_order = NEW.sort_order, description = NEW.description,
    department = COALESCE(NEW.department, 'voorkant'), foto_url = NEW.foto_url, title_en = NEW.title_en, description_en = NEW.description_en,
    title_es = NEW.title_es, description_es = NEW.description_es, kop = NEW.kop, kop_en = NEW.kop_en, kop_es = NEW.kop_es,
    kant = NEW.kant, markering = NEW.markering, bron_sleutel = NEW.bron_sleutel, ouder_sleutel = NEW.ouder_sleutel
   WHERE template_id = NEW.id AND due_date = vandaag AND completed = false AND COALESCE(archived,false) = false;
  IF NOT EXISTS (SELECT 1 FROM foh_tasks WHERE template_id = NEW.id AND due_date = vandaag AND COALESCE(archived,false) = false) THEN
    INSERT INTO foh_tasks (location, title, due_date, priority, category, phase, template_id, estimated_minutes, sort_order, description, department, foto_url,
      title_en, description_en, title_es, description_es, kop, kop_en, kop_es, kant, markering, bron_sleutel, ouder_sleutel)
    VALUES (NEW.location, NEW.title, vandaag, NEW.priority, NEW.category, NEW.phase, NEW.id, NEW.estimated_minutes, NEW.sort_order, NEW.description,
      COALESCE(NEW.department, 'voorkant'), NEW.foto_url, NEW.title_en, NEW.description_en, NEW.title_es, NEW.description_es,
      NEW.kop, NEW.kop_en, NEW.kop_es, NEW.kant, NEW.markering, NEW.bron_sleutel, NEW.ouder_sleutel)
    ON CONFLICT DO NOTHING;
  END IF;
  RETURN NEW;
END $f$;
`;
const importFn = `
-- Herhaalbare releaseactie: alleen Midsland/keuken, voegt nooit dubbel toe, overschrijft of verwijdert niets.
-- Een fase met een al actieve eigen (niet-pdf) Midsland-keukenlijst wordt overgeslagen.
CREATE OR REPLACE FUNCTION public.importeer_midsland_keukenlijsten() RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $f$
DECLARE uitkomst jsonb := '{}'::jsonb; f text; aantal integer;
BEGIN
  IF auth.uid() IS NOT NULL THEN RAISE EXCEPTION 'Alleen als releaseactie uit te voeren'; END IF;
  FOREACH f IN ARRAY ARRAY['open','tussen','sluit'] LOOP
    IF EXISTS (SELECT 1 FROM foh_daily_templates WHERE location='Midsland' AND department='keuken' AND phase=f AND is_active AND bron_sleutel IS NULL) THEN
      uitkomst := uitkomst || jsonb_build_object(f, 'overgeslagen: er is al een actieve eigen keukenlijst');
      CONTINUE;
    END IF;
    INSERT INTO foh_daily_templates (location, phase, title, title_en, title_es, description, description_en, description_es,
      kop, kop_en, kop_es, kant, markering, bron_sleutel, ouder_sleutel, sort_order, priority, category, repeat_type, template_name, is_active, department)
    SELECT 'Midsland', v.fase, v.title, v.title_en, v.title_es, v.description, v.description_en, v.description_es,
      v.kop, v.kop_en, v.kop_es, v.kant, v.markering, v.bron_sleutel, v.ouder_sleutel, v.sort_order, 2, 'Keuken', 'daily', 'Keukenlijst', true, 'keuken'
    FROM (VALUES
      ${rijen}
    ) AS v(bron_sleutel, ouder_sleutel, fase, kant, kop, kop_en, kop_es, title, title_en, title_es, description, description_en, description_es, markering, sort_order)
    WHERE v.fase = f
    ORDER BY v.sort_order
    ON CONFLICT (location, bron_sleutel) WHERE bron_sleutel IS NOT NULL DO NOTHING;
    GET DIAGNOSTICS aantal = ROW_COUNT;
    uitkomst := uitkomst || jsonb_build_object(f, aantal);
  END LOOP;
  RETURN uitkomst;
END $f$;
REVOKE ALL ON FUNCTION public.importeer_midsland_keukenlijsten() FROM PUBLIC, anon, authenticated;
SELECT public.importeer_midsland_keukenlijsten();
`;
writeFileSync('db/releases/midsland-keukenlijsten.sql', `-- GEGENEREERD door scripts/genereer-keukenlijsten-sql.ts — niet met de hand wijzigen.\n${kolommen}\n${importFn}`);
console.log('ok', keukenPdfRijen().length);
