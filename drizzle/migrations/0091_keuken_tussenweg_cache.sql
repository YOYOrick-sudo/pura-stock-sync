CREATE TABLE public.keuken_tussenweg_cache (
  sleutel text PRIMARY KEY,
  waarde jsonb NOT NULL,
  bijgewerkt_op timestamptz NOT NULL DEFAULT now()
);
REVOKE ALL ON public.keuken_tussenweg_cache FROM anon, authenticated;
GRANT ALL ON public.keuken_tussenweg_cache TO service_role;
ALTER TABLE public.keuken_tussenweg_cache ENABLE ROW LEVEL SECURITY;