CREATE TABLE public.foodbar_keuken_vertaling_cache (
 sleutel text PRIMARY KEY,
 locatie text NOT NULL CHECK (locatie = 'Midsland'),
 afdeling text NOT NULL CHECK (afdeling = 'keuken'),
 aangevraagd_door uuid NOT NULL REFERENCES auth.users(id),
 status text NOT NULL DEFAULT 'bezig' CHECK (status IN ('bezig','klaar','mislukt')),
 resultaat jsonb,
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.foodbar_keuken_vertaling_cache TO service_role;
REVOKE ALL ON public.foodbar_keuken_vertaling_cache FROM anon, authenticated;
ALTER TABLE public.foodbar_keuken_vertaling_cache ENABLE ROW LEVEL SECURITY;
CREATE INDEX foodbar_keuken_vertaling_created ON public.foodbar_keuken_vertaling_cache(created_at);
CREATE FUNCTION public.foodbar_keuken_vertaling_claim(_sleutel text, _user uuid) RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE bestaand text;
BEGIN
 PERFORM pg_advisory_xact_lock(hashtext('foodbar_keuken_vertaling_budget'));
 SELECT status INTO bestaand FROM public.foodbar_keuken_vertaling_cache WHERE sleutel = _sleutel;
 IF FOUND THEN RETURN bestaand; END IF;
 IF (SELECT count(*) FROM public.foodbar_keuken_vertaling_cache WHERE created_at > now() - interval '1 hour') >= 30 THEN RETURN 'limiet'; END IF;
 DELETE FROM public.foodbar_keuken_vertaling_cache WHERE created_at < now() - interval '30 days';
 IF (SELECT count(*) FROM public.foodbar_keuken_vertaling_cache) >= 2000 THEN RETURN 'limiet'; END IF;
 INSERT INTO public.foodbar_keuken_vertaling_cache(sleutel, locatie, afdeling, aangevraagd_door) VALUES (_sleutel,'Midsland','keuken',_user);
 RETURN 'nieuw';
END $$;
REVOKE ALL ON FUNCTION public.foodbar_keuken_vertaling_claim(text,uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.foodbar_keuken_vertaling_claim(text,uuid) TO service_role;