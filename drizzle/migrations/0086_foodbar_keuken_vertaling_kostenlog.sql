CREATE TABLE public.foodbar_keuken_vertaling_kosten (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), sleutel text NOT NULL, tekst_tekens integer NOT NULL CHECK (tekst_tekens BETWEEN 0 AND 48000), created_at timestamptz NOT NULL DEFAULT now());
GRANT ALL ON public.foodbar_keuken_vertaling_kosten TO service_role;
ALTER TABLE public.foodbar_keuken_vertaling_kosten ENABLE ROW LEVEL SECURITY;
CREATE INDEX foodbar_keuken_vertaling_kosten_datum ON public.foodbar_keuken_vertaling_kosten(created_at);
CREATE OR REPLACE FUNCTION public.foodbar_keuken_vertaling_claim_v3(_sleutel text, _user uuid, _tekens integer) RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE rij public.foodbar_keuken_vertaling_cache; actief integer;
BEGIN
 IF _tekens < 0 OR _tekens > 24000 OR length(_sleutel) <> 64 THEN RAISE EXCEPTION 'invalid translation claim'; END IF;
 PERFORM pg_advisory_xact_lock(hashtext('foodbar_keuken_vertaling_budget'));
 SELECT * INTO rij FROM public.foodbar_keuken_vertaling_cache WHERE sleutel=_sleutel;
 IF FOUND THEN
  IF rij.status='klaar' THEN RETURN 'klaar'; END IF;
  IF rij.status='bezig' THEN RETURN 'bezig'; END IF;
  IF NOT rij.veilig_herstel OR rij.pogingen>=2 THEN RETURN 'mislukt'; END IF;
  IF rij.opnieuw_na>now() THEN RETURN 'wachten'; END IF;
 END IF;
 SELECT count(*) INTO actief FROM public.foodbar_keuken_vertaling_cache WHERE status='bezig' AND updated_at>now()-interval '5 minutes';
 IF actief>=3 THEN RETURN 'wachten'; END IF;
 IF (SELECT coalesce(sum(tekst_tekens),0) FROM public.foodbar_keuken_vertaling_kosten WHERE created_at>now()-interval '1 hour')+2*_tekens>600000 OR (SELECT coalesce(sum(tekst_tekens),0) FROM public.foodbar_keuken_vertaling_kosten WHERE created_at>now()-interval '24 hours')+2*_tekens>2000000 THEN RETURN 'limiet'; END IF;
 IF rij.sleutel IS NOT NULL THEN
  UPDATE public.foodbar_keuken_vertaling_cache SET status='bezig',veilig_herstel=false,pogingen=pogingen+1,updated_at=now() WHERE sleutel=_sleutel;
 ELSE
  DELETE FROM public.foodbar_keuken_vertaling_cache WHERE status='klaar' AND created_at<now()-interval '30 days';
  IF (SELECT count(*) FROM public.foodbar_keuken_vertaling_cache)>=2000 THEN
   DELETE FROM public.foodbar_keuken_vertaling_cache WHERE sleutel IN (SELECT sleutel FROM public.foodbar_keuken_vertaling_cache WHERE status='klaar' ORDER BY updated_at LIMIT 100);
  END IF;
  IF (SELECT count(*) FROM public.foodbar_keuken_vertaling_cache)>=2000 THEN RETURN 'limiet'; END IF;
  INSERT INTO public.foodbar_keuken_vertaling_cache(sleutel,locatie,afdeling,aangevraagd_door,tekst_tekens) VALUES(_sleutel,'Midsland','keuken',_user,_tekens);
 END IF;
 INSERT INTO public.foodbar_keuken_vertaling_kosten(sleutel,tekst_tekens) VALUES(_sleutel,2*_tekens);
 DELETE FROM public.foodbar_keuken_vertaling_kosten WHERE created_at<now()-interval '30 days';
 RETURN 'nieuw';
END $$;
REVOKE ALL ON FUNCTION public.foodbar_keuken_vertaling_claim_v3(text,uuid,integer) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.foodbar_keuken_vertaling_claim_v3(text,uuid,integer) TO service_role;