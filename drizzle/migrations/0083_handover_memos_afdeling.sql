ALTER TABLE public.handover_memos ADD COLUMN IF NOT EXISTS afdeling text NOT NULL DEFAULT 'bediening';
ALTER TABLE public.handover_memos ADD CONSTRAINT handover_memos_afdeling_check CHECK (afdeling IN ('bediening','keuken'));
CREATE INDEX IF NOT EXISTS handover_memos_loc_afd_idx ON public.handover_memos (location, afdeling, created_at DESC);