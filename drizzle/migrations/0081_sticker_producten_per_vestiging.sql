ALTER TABLE public.sticker_producten ADD COLUMN vestiging text NOT NULL DEFAULT 'West';
DROP INDEX IF EXISTS public.idx_sticker_producten_naam;
CREATE UNIQUE INDEX idx_sticker_producten_vestiging_naam ON public.sticker_producten (vestiging, lower(naam));
CREATE INDEX idx_sticker_producten_vestiging_geprint ON public.sticker_producten (vestiging, keer_geprint DESC);

DROP POLICY IF EXISTS authenticated_select_sticker_producten ON public.sticker_producten;
DROP POLICY IF EXISTS authenticated_update_sticker_producten ON public.sticker_producten;
CREATE POLICY authenticated_select_sticker_producten ON public.sticker_producten FOR SELECT TO authenticated
  USING ((select public.is_actief_teamlid()) AND ((select public.heeft_vestiging((select auth.uid()), vestiging)) OR (select public.has_role((select auth.uid()), 'owner')) OR (select public.has_role((select auth.uid()), 'admin'))));
CREATE POLICY authenticated_update_sticker_producten ON public.sticker_producten FOR UPDATE TO authenticated
  USING ((select public.is_actief_teamlid()) AND ((select public.heeft_vestiging((select auth.uid()), vestiging)) OR (select public.has_role((select auth.uid()), 'owner')) OR (select public.has_role((select auth.uid()), 'admin'))))
  WITH CHECK ((select public.is_actief_teamlid()) AND ((select public.heeft_vestiging((select auth.uid()), vestiging)) OR (select public.has_role((select auth.uid()), 'owner')) OR (select public.has_role((select auth.uid()), 'admin'))));

CREATE OR REPLACE FUNCTION public.sticker_producten_bump_vestiging(_vestiging text, _naam text, _type text, _tht integer)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE result_id uuid;
BEGIN
  IF _vestiging NOT IN ('West','Midsland') THEN RAISE EXCEPTION 'ongeldige vestiging'; END IF;
  IF NOT (public.is_actief_teamlid() AND (public.heeft_vestiging(auth.uid(), _vestiging) OR public.has_role(auth.uid(),'owner') OR public.has_role(auth.uid(),'admin'))) THEN
    RAISE EXCEPTION 'geen toegang tot vestiging';
  END IF;
  IF _naam IS NULL OR length(trim(_naam)) = 0 THEN RAISE EXCEPTION 'naam is verplicht'; END IF;
  IF _type IS NOT NULL AND _type NOT IN ('ontdooid','bereid','vrij') THEN RAISE EXCEPTION 'ongeldig type'; END IF;
  INSERT INTO public.sticker_producten (vestiging, naam, laatst_type, laatst_tht_dagen)
  VALUES (_vestiging, trim(_naam), _type, _tht)
  ON CONFLICT (vestiging, (lower(naam))) DO UPDATE
    SET keer_geprint = public.sticker_producten.keer_geprint + 1,
        laatst_type = EXCLUDED.laatst_type,
        laatst_tht_dagen = EXCLUDED.laatst_tht_dagen,
        laatst_geprint = now()
  RETURNING id INTO result_id;
  RETURN result_id;
END; $$;
REVOKE EXECUTE ON FUNCTION public.sticker_producten_bump_vestiging(text,text,text,integer) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.sticker_producten_bump_vestiging(text,text,text,integer) TO authenticated;

-- Oude versie blijft werken voor nog geopende tablets: telt bij West.
CREATE OR REPLACE FUNCTION public.sticker_producten_bump(_naam text, _type text, _tht integer)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE result_id uuid;
BEGIN
  IF _naam IS NULL OR length(trim(_naam)) = 0 THEN RAISE EXCEPTION 'naam is verplicht'; END IF;
  IF _type IS NOT NULL AND _type NOT IN ('ontdooid','bereid','vrij') THEN RAISE EXCEPTION 'ongeldig type'; END IF;
  INSERT INTO public.sticker_producten (vestiging, naam, laatst_type, laatst_tht_dagen)
  VALUES ('West', trim(_naam), _type, _tht)
  ON CONFLICT (vestiging, (lower(naam))) DO UPDATE
    SET keer_geprint = public.sticker_producten.keer_geprint + 1,
        laatst_type = EXCLUDED.laatst_type,
        laatst_tht_dagen = EXCLUDED.laatst_tht_dagen,
        laatst_geprint = now()
  RETURNING id INTO result_id;
  RETURN result_id;
END; $$;
COMMENT ON FUNCTION public.sticker_producten_bump(text,text,integer) IS 'DEPRECATED: replaced by sticker_producten_bump_vestiging';