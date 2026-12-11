-- De eigen wachtrij van Midsland is bereikbaar via de geverifieerde Weblink-verbinding.
CREATE TABLE public.midsland_print_jobs (
  LIKE public.print_jobs INCLUDING DEFAULTS,
  midsland_geclaimd_op timestamptz,
  PRIMARY KEY (id),
  CHECK (vestiging IS NOT NULL AND vestiging = 'Midsland'),
  CHECK (status IN ('pending', 'printing', 'done', 'error'))
);
ALTER TABLE public.midsland_print_jobs ALTER COLUMN vestiging SET DEFAULT 'Midsland';
CREATE INDEX midsland_print_jobs_wachtrij ON public.midsland_print_jobs (created_at, id) WHERE status = 'pending';
CREATE UNIQUE INDEX midsland_print_jobs_een_bezig ON public.midsland_print_jobs ((true)) WHERE status = 'printing';
ALTER TABLE public.midsland_print_jobs ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.midsland_print_jobs FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT (recipe_id, zpl, label_omschrijving, vestiging, bron)
  ON public.midsland_print_jobs TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.midsland_print_jobs TO service_role;
CREATE POLICY midsland_print_jobs_lezen ON public.midsland_print_jobs
  FOR SELECT TO authenticated
  USING (public.is_actief_teamlid() AND public.heeft_vestiging(auth.uid(), 'Midsland'));
CREATE POLICY midsland_print_jobs_invoegen ON public.midsland_print_jobs
  FOR INSERT TO authenticated
  WITH CHECK (public.is_actief_teamlid() AND public.heeft_vestiging(auth.uid(), 'Midsland')
    AND aangemaakt_door = auth.uid() AND status = 'pending'
    AND midsland_geclaimd_op IS NULL AND geprint_op IS NULL);

-- De geverifieerde Weblink-verbinding roept deze functie periodiek aan. Bij verlies
-- van de verbinding blijft een reeds aangeboden etiket geblokkeerd voor herdruk.
CREATE FUNCTION public.midsland_print_heartbeat() RETURNS void
LANGUAGE plpgsql SECURITY INVOKER SET search_path = pg_catalog
AS $$
BEGIN
  INSERT INTO public.print_bridge_status (vestiging, laatste_claim)
  VALUES ('Midsland', now())
  ON CONFLICT (vestiging) DO UPDATE SET laatste_claim = now(), updated_at = now();

  UPDATE public.midsland_print_jobs
  SET status = 'error', foutmelding = 'Verzending onzeker; niet automatisch opnieuw printen'
  WHERE vestiging = 'Midsland' AND status = 'printing'
    AND coalesce(midsland_geclaimd_op, created_at) <= now() - interval '5 minutes';
END;
$$;

CREATE FUNCTION public.midsland_claim_print_job() RETURNS TABLE(id uuid, zpl text)
LANGUAGE plpgsql SECURITY INVOKER SET search_path = pg_catalog
AS $$
BEGIN
  -- Twee overlappende sockets bij opnieuw verbinden mogen niet tegelijk reserveren.
  IF NOT pg_try_advisory_xact_lock(hashtextextended('public.midsland_print_jobs:Midsland', 0)) THEN RETURN; END IF;
  IF EXISTS (SELECT FROM public.midsland_print_jobs j WHERE j.vestiging = 'Midsland' AND j.status = 'printing') THEN RETURN; END IF;
  IF EXISTS (SELECT FROM public.zebra_testetiket t WHERE t.verloopt_op > now()
    AND t.status IN ('aangevraagd', 'kanaal_aangevraagd', 'verificatie', 'verzenden')) THEN RETURN; END IF;

  RETURN QUERY
    WITH volgende AS (
      SELECT j.id FROM public.midsland_print_jobs j
      WHERE j.vestiging = 'Midsland' AND j.status = 'pending'
      ORDER BY j.created_at, j.id
      LIMIT 1 FOR UPDATE SKIP LOCKED
    )
    UPDATE public.midsland_print_jobs j SET status = 'printing', midsland_geclaimd_op = now()
    FROM volgende WHERE j.id = volgende.id
    RETURNING j.id, j.zpl;
END;
$$;

CREATE FUNCTION public.midsland_finish_print_job(_id uuid, _sent boolean, _ongeldig boolean DEFAULT false)
RETURNS boolean
LANGUAGE plpgsql SECURITY INVOKER SET search_path = pg_catalog
AS $$
DECLARE
  v_status text;
  v_fout text;
BEGIN
  IF _sent IS NULL OR _ongeldig IS NULL OR (_sent AND _ongeldig) THEN RETURN false; END IF;
  v_status := CASE WHEN _sent THEN 'done' ELSE 'error' END;
  v_fout := CASE
    WHEN _sent THEN NULL
    WHEN _ongeldig THEN 'Ongeldig etiket; niets verstuurd'
    ELSE 'Verzending onzeker; niet automatisch opnieuw printen'
  END;

  UPDATE public.midsland_print_jobs j
  SET status = v_status, foutmelding = v_fout, geprint_op = CASE WHEN _sent THEN now() END
  WHERE j.id = _id AND j.vestiging = 'Midsland'
    AND j.status = 'printing' AND j.midsland_geclaimd_op IS NOT NULL;
  IF FOUND THEN
    IF _sent THEN
      INSERT INTO public.print_bridge_status (vestiging, laatste_print)
      VALUES ('Midsland', now())
      ON CONFLICT (vestiging) DO UPDATE SET laatste_print = now(), updated_at = now();
    END IF;
    RETURN true;
  END IF;

  -- Idempotente bevestiging na netwerkverlies. Dezelfde opdracht gaat nooit terug naar pending.
  RETURN EXISTS (
    SELECT FROM public.midsland_print_jobs j WHERE j.id = _id AND j.vestiging = 'Midsland'
      AND j.midsland_geclaimd_op IS NOT NULL AND j.status = v_status
      AND j.foutmelding IS NOT DISTINCT FROM v_fout
  );
END;
$$;

REVOKE ALL ON FUNCTION public.midsland_print_heartbeat(),
  public.midsland_claim_print_job(), public.midsland_finish_print_job(uuid, boolean, boolean)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.midsland_print_heartbeat(),
  public.midsland_claim_print_job(), public.midsland_finish_print_job(uuid, boolean, boolean)
  TO service_role;
