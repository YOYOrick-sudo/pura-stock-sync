DROP POLICY IF EXISTS leveranciers_select ON public.leveranciers;
CREATE POLICY leveranciers_select ON public.leveranciers FOR SELECT TO authenticated
USING (EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = (select auth.uid()) AND ur.is_active));

DROP POLICY IF EXISTS lev_vest_config_select ON public.leverancier_vestiging_config;
CREATE POLICY lev_vest_config_select ON public.leverancier_vestiging_config FOR SELECT TO authenticated
USING (public.heeft_vestiging((select auth.uid()), vestiging)
  OR public.has_role((select auth.uid()), 'manager'::app_role)
  OR public.has_role((select auth.uid()), 'owner'::app_role)
  OR public.has_role((select auth.uid()), 'admin'::app_role));

CREATE OR REPLACE FUNCTION public.ingredienten_merge(_keep uuid, _drop uuid[])
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  affected integer := 0;
  keep_naam text;
BEGIN
  IF NOT (public.has_role(auth.uid(), 'manager'::app_role)
       OR public.has_role(auth.uid(), 'owner'::app_role)
       OR public.has_role(auth.uid(), 'admin'::app_role)) THEN
    RAISE EXCEPTION 'Geen toestemming' USING ERRCODE = '42501';
  END IF;
  IF _keep IS NULL OR _drop IS NULL OR array_length(_drop, 1) IS NULL THEN
    RAISE EXCEPTION 'keep en drop zijn verplicht';
  END IF;
  IF _keep = ANY(_drop) THEN
    RAISE EXCEPTION 'keep mag niet in drop staan';
  END IF;

  SELECT naam INTO keep_naam FROM public.artikelen WHERE id = _keep;
  IF keep_naam IS NULL THEN
    RAISE EXCEPTION 'Doel-artikel bestaat niet';
  END IF;

  UPDATE public.recept_ingredienten
     SET ingredient_id = _keep,
         naam = keep_naam
   WHERE ingredient_id = ANY(_drop);
  GET DIAGNOSTICS affected = ROW_COUNT;

  DELETE FROM public.artikelen WHERE id = ANY(_drop);

  RETURN affected;
END;
$function$;