CREATE TABLE public.zebra_testetiket (
  request_id uuid PRIMARY KEY,
  status text NOT NULL DEFAULT 'aangevraagd',
  aangevraagd_op timestamptz NOT NULL DEFAULT now(),
  verloopt_op timestamptz NOT NULL,
  bijgewerkt_op timestamptz NOT NULL DEFAULT now(),
  model text,
  model_ok boolean,
  mac_ok boolean,
  reden text,
  CONSTRAINT zebra_testetiket_status_chk CHECK (status IN ('aangevraagd','kanaal_aangevraagd','verificatie','verzenden','verzonden','onzeker','geweigerd_identiteit','fout_verificatie','verlopen'))
);
CREATE UNIQUE INDEX zebra_testetiket_een_actief ON public.zebra_testetiket ((true))
  WHERE status IN ('aangevraagd','kanaal_aangevraagd','verificatie','verzenden');
ALTER TABLE public.zebra_testetiket ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.zebra_testetiket FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.zebra_testetiket TO service_role;
COMMENT ON TABLE public.zebra_testetiket IS 'Server-only state voor één Zebra Midsland-diagnosetestetiket; geen clientrechten.';