BEGIN;
CREATE TABLE IF NOT EXISTS public.liveceylon_state (
    scope text PRIMARY KEY,
    payload jsonb NOT NULL CHECK (jsonb_typeof(payload) = 'object'),
    version bigint NOT NULL DEFAULT 1 CHECK (version > 0),
    updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.liveceylon_state ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.liveceylon_state FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.liveceylon_state TO service_role;
COMMIT;
