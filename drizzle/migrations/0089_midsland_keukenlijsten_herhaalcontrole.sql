DO $$ DECLARE r jsonb := public.importeer_midsland_keukenlijsten(); k text; BEGIN
  FOR k IN SELECT jsonb_object_keys(r) LOOP
    IF jsonb_typeof(r->k) = 'number' AND (r->>k)::int > 0 THEN RAISE EXCEPTION 'Herhaalde keukenlijst-import voegde % rijen toe voor %', r->>k, k; END IF;
  END LOOP;
  RAISE NOTICE 'herhaalcontrole %', r;
END $$;