BEGIN;
-- Private per-collection read models; canonical compatibility payload remains write source.
CREATE TABLE IF NOT EXISTS public.lc_categories (
 scope text NOT NULL REFERENCES public.liveceylon_state(scope) ON DELETE CASCADE,
 id text NOT NULL,
 position integer NOT NULL CHECK (position >= 0),
 record jsonb NOT NULL CHECK (jsonb_typeof(record) = 'object'),
 PRIMARY KEY(scope,id)
);
ALTER TABLE public.lc_categories ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.lc_categories FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.lc_categories TO service_role;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON public.lc_categories FROM service_role;
CREATE INDEX IF NOT EXISTS lc_categories_order_idx ON public.lc_categories(scope,position);
CREATE TABLE IF NOT EXISTS public.lc_events (
 scope text NOT NULL REFERENCES public.liveceylon_state(scope) ON DELETE CASCADE,
 id text NOT NULL,
 position integer NOT NULL CHECK (position >= 0),
 record jsonb NOT NULL CHECK (jsonb_typeof(record) = 'object'),
 PRIMARY KEY(scope,id)
);
ALTER TABLE public.lc_events ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.lc_events FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.lc_events TO service_role;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON public.lc_events FROM service_role;
CREATE INDEX IF NOT EXISTS lc_events_order_idx ON public.lc_events(scope,position);
CREATE TABLE IF NOT EXISTS public.lc_articles (
 scope text NOT NULL REFERENCES public.liveceylon_state(scope) ON DELETE CASCADE,
 id text NOT NULL,
 position integer NOT NULL CHECK (position >= 0),
 record jsonb NOT NULL CHECK (jsonb_typeof(record) = 'object'),
 PRIMARY KEY(scope,id)
);
ALTER TABLE public.lc_articles ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.lc_articles FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.lc_articles TO service_role;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON public.lc_articles FROM service_role;
CREATE INDEX IF NOT EXISTS lc_articles_order_idx ON public.lc_articles(scope,position);
CREATE TABLE IF NOT EXISTS public.lc_organizations (
 scope text NOT NULL REFERENCES public.liveceylon_state(scope) ON DELETE CASCADE,
 id text NOT NULL,
 position integer NOT NULL CHECK (position >= 0),
 record jsonb NOT NULL CHECK (jsonb_typeof(record) = 'object'),
 PRIMARY KEY(scope,id)
);
ALTER TABLE public.lc_organizations ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.lc_organizations FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.lc_organizations TO service_role;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON public.lc_organizations FROM service_role;
CREATE INDEX IF NOT EXISTS lc_organizations_order_idx ON public.lc_organizations(scope,position);
CREATE TABLE IF NOT EXISTS public.lc_sponsorships (
 scope text NOT NULL REFERENCES public.liveceylon_state(scope) ON DELETE CASCADE,
 id text NOT NULL,
 position integer NOT NULL CHECK (position >= 0),
 record jsonb NOT NULL CHECK (jsonb_typeof(record) = 'object'),
 PRIMARY KEY(scope,id)
);
ALTER TABLE public.lc_sponsorships ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.lc_sponsorships FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.lc_sponsorships TO service_role;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON public.lc_sponsorships FROM service_role;
CREATE INDEX IF NOT EXISTS lc_sponsorships_order_idx ON public.lc_sponsorships(scope,position);
CREATE TABLE IF NOT EXISTS public.lc_talent_profiles (
 scope text NOT NULL REFERENCES public.liveceylon_state(scope) ON DELETE CASCADE,
 id text NOT NULL,
 position integer NOT NULL CHECK (position >= 0),
 record jsonb NOT NULL CHECK (jsonb_typeof(record) = 'object'),
 PRIMARY KEY(scope,id)
);
ALTER TABLE public.lc_talent_profiles ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.lc_talent_profiles FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.lc_talent_profiles TO service_role;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON public.lc_talent_profiles FROM service_role;
CREATE INDEX IF NOT EXISTS lc_talent_profiles_order_idx ON public.lc_talent_profiles(scope,position);
CREATE TABLE IF NOT EXISTS public.lc_aspire_entries (
 scope text NOT NULL REFERENCES public.liveceylon_state(scope) ON DELETE CASCADE,
 id text NOT NULL,
 position integer NOT NULL CHECK (position >= 0),
 record jsonb NOT NULL CHECK (jsonb_typeof(record) = 'object'),
 PRIMARY KEY(scope,id)
);
ALTER TABLE public.lc_aspire_entries ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.lc_aspire_entries FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.lc_aspire_entries TO service_role;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON public.lc_aspire_entries FROM service_role;
CREATE INDEX IF NOT EXISTS lc_aspire_entries_order_idx ON public.lc_aspire_entries(scope,position);
CREATE TABLE IF NOT EXISTS public.lc_opportunities (
 scope text NOT NULL REFERENCES public.liveceylon_state(scope) ON DELETE CASCADE,
 id text NOT NULL,
 position integer NOT NULL CHECK (position >= 0),
 record jsonb NOT NULL CHECK (jsonb_typeof(record) = 'object'),
 PRIMARY KEY(scope,id)
);
ALTER TABLE public.lc_opportunities ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.lc_opportunities FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.lc_opportunities TO service_role;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON public.lc_opportunities FROM service_role;
CREATE INDEX IF NOT EXISTS lc_opportunities_order_idx ON public.lc_opportunities(scope,position);
CREATE TABLE IF NOT EXISTS public.lc_pages (
 scope text NOT NULL REFERENCES public.liveceylon_state(scope) ON DELETE CASCADE,
 id text NOT NULL,
 position integer NOT NULL CHECK (position >= 0),
 record jsonb NOT NULL CHECK (jsonb_typeof(record) = 'object'),
 PRIMARY KEY(scope,id)
);
ALTER TABLE public.lc_pages ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.lc_pages FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.lc_pages TO service_role;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON public.lc_pages FROM service_role;
CREATE INDEX IF NOT EXISTS lc_pages_order_idx ON public.lc_pages(scope,position);
CREATE TABLE IF NOT EXISTS public.lc_footers (
 scope text NOT NULL REFERENCES public.liveceylon_state(scope) ON DELETE CASCADE,
 id text NOT NULL,
 position integer NOT NULL CHECK (position >= 0),
 record jsonb NOT NULL CHECK (jsonb_typeof(record) = 'object'),
 PRIMARY KEY(scope,id)
);
ALTER TABLE public.lc_footers ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.lc_footers FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.lc_footers TO service_role;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON public.lc_footers FROM service_role;
CREATE INDEX IF NOT EXISTS lc_footers_order_idx ON public.lc_footers(scope,position);
CREATE TABLE IF NOT EXISTS public.lc_calendar_settings (
 scope text NOT NULL REFERENCES public.liveceylon_state(scope) ON DELETE CASCADE,
 id text NOT NULL,
 position integer NOT NULL CHECK (position >= 0),
 record jsonb NOT NULL CHECK (jsonb_typeof(record) = 'object'),
 PRIMARY KEY(scope,id)
);
ALTER TABLE public.lc_calendar_settings ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.lc_calendar_settings FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.lc_calendar_settings TO service_role;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON public.lc_calendar_settings FROM service_role;
CREATE INDEX IF NOT EXISTS lc_calendar_settings_order_idx ON public.lc_calendar_settings(scope,position);
CREATE TABLE IF NOT EXISTS public.lc_memory_batches (
 scope text NOT NULL REFERENCES public.liveceylon_state(scope) ON DELETE CASCADE,
 id text NOT NULL,
 position integer NOT NULL CHECK (position >= 0),
 record jsonb NOT NULL CHECK (jsonb_typeof(record) = 'object'),
 PRIMARY KEY(scope,id)
);
ALTER TABLE public.lc_memory_batches ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.lc_memory_batches FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.lc_memory_batches TO service_role;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON public.lc_memory_batches FROM service_role;
CREATE INDEX IF NOT EXISTS lc_memory_batches_order_idx ON public.lc_memory_batches(scope,position);
CREATE TABLE IF NOT EXISTS public.lc_memory_comments (
 scope text NOT NULL REFERENCES public.liveceylon_state(scope) ON DELETE CASCADE,
 id text NOT NULL,
 position integer NOT NULL CHECK (position >= 0),
 record jsonb NOT NULL CHECK (jsonb_typeof(record) = 'object'),
 PRIMARY KEY(scope,id)
);
ALTER TABLE public.lc_memory_comments ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.lc_memory_comments FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.lc_memory_comments TO service_role;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON public.lc_memory_comments FROM service_role;
CREATE INDEX IF NOT EXISTS lc_memory_comments_order_idx ON public.lc_memory_comments(scope,position);
CREATE TABLE IF NOT EXISTS public.lc_media_assets (
 scope text NOT NULL REFERENCES public.liveceylon_state(scope) ON DELETE CASCADE,
 id text NOT NULL,
 position integer NOT NULL CHECK (position >= 0),
 record jsonb NOT NULL CHECK (jsonb_typeof(record) = 'object'),
 PRIMARY KEY(scope,id)
);
ALTER TABLE public.lc_media_assets ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.lc_media_assets FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.lc_media_assets TO service_role;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON public.lc_media_assets FROM service_role;
CREATE INDEX IF NOT EXISTS lc_media_assets_order_idx ON public.lc_media_assets(scope,position);
CREATE TABLE IF NOT EXISTS public.lc_page_layouts (
 scope text NOT NULL REFERENCES public.liveceylon_state(scope) ON DELETE CASCADE,
 id text NOT NULL,
 position integer NOT NULL CHECK (position >= 0),
 record jsonb NOT NULL CHECK (jsonb_typeof(record) = 'object'),
 PRIMARY KEY(scope,id)
);
ALTER TABLE public.lc_page_layouts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.lc_page_layouts FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.lc_page_layouts TO service_role;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON public.lc_page_layouts FROM service_role;
CREATE INDEX IF NOT EXISTS lc_page_layouts_order_idx ON public.lc_page_layouts(scope,position);
CREATE TABLE IF NOT EXISTS public.lc_event_orders (
 scope text NOT NULL REFERENCES public.liveceylon_state(scope) ON DELETE CASCADE,
 id text NOT NULL,
 position integer NOT NULL CHECK (position >= 0),
 record jsonb NOT NULL CHECK (jsonb_typeof(record) = 'object'),
 PRIMARY KEY(scope,id)
);
ALTER TABLE public.lc_event_orders ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.lc_event_orders FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.lc_event_orders TO service_role;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON public.lc_event_orders FROM service_role;
CREATE INDEX IF NOT EXISTS lc_event_orders_order_idx ON public.lc_event_orders(scope,position);
CREATE INDEX IF NOT EXISTS lc_events_category_idx ON public.lc_events(scope,(record->>'category'),(record->>'date'));
CREATE INDEX IF NOT EXISTS lc_articles_category_idx ON public.lc_articles(scope,(record->>'cat'),(record->>'date'));
CREATE INDEX IF NOT EXISTS lc_memory_comments_batch_idx ON public.lc_memory_comments(scope,(record->>'batchId'),(record->>'status'));
CREATE INDEX IF NOT EXISTS lc_memory_batches_event_idx ON public.lc_memory_batches(scope,(record->>'eventId'));
CREATE OR REPLACE FUNCTION public.lc_sync_read_models()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE old_payload jsonb := '{}'::jsonb;
BEGIN
 IF TG_OP='UPDATE' THEN old_payload:=OLD.payload; END IF;
 IF TG_OP='INSERT' OR (NEW.payload#>'{state,content,categories}') IS DISTINCT FROM (old_payload#>'{state,content,categories}') THEN
  DELETE FROM public.lc_categories WHERE scope=NEW.scope;
  INSERT INTO public.lc_categories(scope,id,position,record)
  SELECT NEW.scope,r->>'id',(n-1)::integer,r FROM jsonb_array_elements(coalesce(NEW.payload#>'{state,content,categories}','[]'::jsonb)) WITH ORDINALITY AS a(r,n);
 END IF;
 IF TG_OP='INSERT' OR (NEW.payload#>'{state,content,events}') IS DISTINCT FROM (old_payload#>'{state,content,events}') THEN
  DELETE FROM public.lc_events WHERE scope=NEW.scope;
  INSERT INTO public.lc_events(scope,id,position,record)
  SELECT NEW.scope,r->>'id',(n-1)::integer,r FROM jsonb_array_elements(coalesce(NEW.payload#>'{state,content,events}','[]'::jsonb)) WITH ORDINALITY AS a(r,n);
 END IF;
 IF TG_OP='INSERT' OR (NEW.payload#>'{state,content,news}') IS DISTINCT FROM (old_payload#>'{state,content,news}') THEN
  DELETE FROM public.lc_articles WHERE scope=NEW.scope;
  INSERT INTO public.lc_articles(scope,id,position,record)
  SELECT NEW.scope,r->>'id',(n-1)::integer,r FROM jsonb_array_elements(coalesce(NEW.payload#>'{state,content,news}','[]'::jsonb)) WITH ORDINALITY AS a(r,n);
 END IF;
 IF TG_OP='INSERT' OR (NEW.payload#>'{state,content,orgs}') IS DISTINCT FROM (old_payload#>'{state,content,orgs}') THEN
  DELETE FROM public.lc_organizations WHERE scope=NEW.scope;
  INSERT INTO public.lc_organizations(scope,id,position,record)
  SELECT NEW.scope,r->>'id',(n-1)::integer,r FROM jsonb_array_elements(coalesce(NEW.payload#>'{state,content,orgs}','[]'::jsonb)) WITH ORDINALITY AS a(r,n);
 END IF;
 IF TG_OP='INSERT' OR (NEW.payload#>'{state,content,sponsors}') IS DISTINCT FROM (old_payload#>'{state,content,sponsors}') THEN
  DELETE FROM public.lc_sponsorships WHERE scope=NEW.scope;
  INSERT INTO public.lc_sponsorships(scope,id,position,record)
  SELECT NEW.scope,r->>'id',(n-1)::integer,r FROM jsonb_array_elements(coalesce(NEW.payload#>'{state,content,sponsors}','[]'::jsonb)) WITH ORDINALITY AS a(r,n);
 END IF;
 IF TG_OP='INSERT' OR (NEW.payload#>'{state,content,talent}') IS DISTINCT FROM (old_payload#>'{state,content,talent}') THEN
  DELETE FROM public.lc_talent_profiles WHERE scope=NEW.scope;
  INSERT INTO public.lc_talent_profiles(scope,id,position,record)
  SELECT NEW.scope,r->>'id',(n-1)::integer,r FROM jsonb_array_elements(coalesce(NEW.payload#>'{state,content,talent}','[]'::jsonb)) WITH ORDINALITY AS a(r,n);
 END IF;
 IF TG_OP='INSERT' OR (NEW.payload#>'{state,content,aspire}') IS DISTINCT FROM (old_payload#>'{state,content,aspire}') THEN
  DELETE FROM public.lc_aspire_entries WHERE scope=NEW.scope;
  INSERT INTO public.lc_aspire_entries(scope,id,position,record)
  SELECT NEW.scope,r->>'id',(n-1)::integer,r FROM jsonb_array_elements(coalesce(NEW.payload#>'{state,content,aspire}','[]'::jsonb)) WITH ORDINALITY AS a(r,n);
 END IF;
 IF TG_OP='INSERT' OR (NEW.payload#>'{state,content,competitions}') IS DISTINCT FROM (old_payload#>'{state,content,competitions}') THEN
  DELETE FROM public.lc_opportunities WHERE scope=NEW.scope;
  INSERT INTO public.lc_opportunities(scope,id,position,record)
  SELECT NEW.scope,r->>'id',(n-1)::integer,r FROM jsonb_array_elements(coalesce(NEW.payload#>'{state,content,competitions}','[]'::jsonb)) WITH ORDINALITY AS a(r,n);
 END IF;
 IF TG_OP='INSERT' OR (NEW.payload#>'{state,content,pages}') IS DISTINCT FROM (old_payload#>'{state,content,pages}') THEN
  DELETE FROM public.lc_pages WHERE scope=NEW.scope;
  INSERT INTO public.lc_pages(scope,id,position,record)
  SELECT NEW.scope,r->>'id',(n-1)::integer,r FROM jsonb_array_elements(coalesce(NEW.payload#>'{state,content,pages}','[]'::jsonb)) WITH ORDINALITY AS a(r,n);
 END IF;
 IF TG_OP='INSERT' OR (NEW.payload#>'{state,content,footers}') IS DISTINCT FROM (old_payload#>'{state,content,footers}') THEN
  DELETE FROM public.lc_footers WHERE scope=NEW.scope;
  INSERT INTO public.lc_footers(scope,id,position,record)
  SELECT NEW.scope,r->>'id',(n-1)::integer,r FROM jsonb_array_elements(coalesce(NEW.payload#>'{state,content,footers}','[]'::jsonb)) WITH ORDINALITY AS a(r,n);
 END IF;
 IF TG_OP='INSERT' OR (NEW.payload#>'{state,content,calendarSettings}') IS DISTINCT FROM (old_payload#>'{state,content,calendarSettings}') THEN
  DELETE FROM public.lc_calendar_settings WHERE scope=NEW.scope;
  INSERT INTO public.lc_calendar_settings(scope,id,position,record)
  SELECT NEW.scope,r->>'id',(n-1)::integer,r FROM jsonb_array_elements(coalesce(NEW.payload#>'{state,content,calendarSettings}','[]'::jsonb)) WITH ORDINALITY AS a(r,n);
 END IF;
 IF TG_OP='INSERT' OR (NEW.payload#>'{memory,batches}') IS DISTINCT FROM (old_payload#>'{memory,batches}') THEN
  DELETE FROM public.lc_memory_batches WHERE scope=NEW.scope;
  INSERT INTO public.lc_memory_batches(scope,id,position,record)
  SELECT NEW.scope,r->>'id',(n-1)::integer,r FROM jsonb_array_elements(coalesce(NEW.payload#>'{memory,batches}','[]'::jsonb)) WITH ORDINALITY AS a(r,n);
 END IF;
 IF TG_OP='INSERT' OR (NEW.payload#>'{memory,comments}') IS DISTINCT FROM (old_payload#>'{memory,comments}') THEN
  DELETE FROM public.lc_memory_comments WHERE scope=NEW.scope;
  INSERT INTO public.lc_memory_comments(scope,id,position,record)
  SELECT NEW.scope,r->>'id',(n-1)::integer,r FROM jsonb_array_elements(coalesce(NEW.payload#>'{memory,comments}','[]'::jsonb)) WITH ORDINALITY AS a(r,n);
 END IF;
 IF TG_OP='INSERT' OR (NEW.payload#>'{mediaAssets}') IS DISTINCT FROM (old_payload#>'{mediaAssets}') THEN
  DELETE FROM public.lc_media_assets WHERE scope=NEW.scope;
  INSERT INTO public.lc_media_assets(scope,id,position,record)
  SELECT NEW.scope,r->>'id',(n-1)::integer,r FROM jsonb_array_elements(coalesce(NEW.payload#>'{mediaAssets}','[]'::jsonb)) WITH ORDINALITY AS a(r,n);
 END IF;
 IF TG_OP='INSERT' OR (NEW.payload#>'{state,layout,pages}') IS DISTINCT FROM (old_payload#>'{state,layout,pages}') THEN
  DELETE FROM public.lc_page_layouts WHERE scope=NEW.scope;
  INSERT INTO public.lc_page_layouts(scope,id,position,record)
  SELECT NEW.scope,k,0,jsonb_build_object('value',v) FROM jsonb_each(coalesce(NEW.payload#>'{state,layout,pages}','{}'::jsonb)) AS a(k,v);
 END IF;
 IF TG_OP='INSERT' OR (NEW.payload#>'{state,eventOrder}') IS DISTINCT FROM (old_payload#>'{state,eventOrder}') THEN
  DELETE FROM public.lc_event_orders WHERE scope=NEW.scope;
  INSERT INTO public.lc_event_orders(scope,id,position,record)
  SELECT NEW.scope,k,0,jsonb_build_object('value',v) FROM jsonb_each(coalesce(NEW.payload#>'{state,eventOrder}','{}'::jsonb)) AS a(k,v);
 END IF;
 RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.lc_sync_read_models() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS lc_sync_models ON public.liveceylon_state;
CREATE TRIGGER lc_sync_models AFTER INSERT OR UPDATE OF payload ON public.liveceylon_state
 FOR EACH ROW EXECUTE FUNCTION public.lc_sync_read_models();
DO $$ BEGIN
 IF EXISTS (SELECT 1 FROM public.liveceylon_state) THEN
  RAISE EXCEPTION 'Apply read-model migration before importing state, or use a reviewed backfill migration';
 END IF;
END $$;
COMMIT;
