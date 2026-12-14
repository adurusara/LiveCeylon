BEGIN;
-- Real many-to-many event membership, one event row with two distinct category links.
CREATE TABLE IF NOT EXISTS public.lc_event_categories (
 scope text NOT NULL,
 event_id text NOT NULL,
 category_id text NOT NULL,
 membership text NOT NULL CHECK (membership IN ('primary','secondary')),
 PRIMARY KEY(scope,event_id,category_id),
 UNIQUE(scope,event_id,membership),
 FOREIGN KEY(scope,event_id) REFERENCES public.lc_events(scope,id) DEFERRABLE INITIALLY DEFERRED,
 FOREIGN KEY(scope,category_id) REFERENCES public.lc_categories(scope,id) DEFERRABLE INITIALLY DEFERRED
);
CREATE INDEX IF NOT EXISTS lc_event_categories_category_idx ON public.lc_event_categories(scope,category_id,event_id);
ALTER TABLE public.lc_event_categories ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.lc_event_categories FROM PUBLIC,anon,authenticated;
GRANT SELECT ON public.lc_event_categories TO service_role;
REVOKE INSERT,UPDATE,DELETE,TRUNCATE ON public.lc_event_categories FROM service_role;
-- Additional network-category links for news, organizations and opportunities.
CREATE TABLE IF NOT EXISTS public.lc_category_memberships (
 scope text NOT NULL,
 collection text NOT NULL CHECK (collection IN ('articles','organizations','opportunities')),
 record_id text NOT NULL,
 category_id text NOT NULL,
 PRIMARY KEY(scope,collection,record_id),
 FOREIGN KEY(scope,category_id) REFERENCES public.lc_categories(scope,id) DEFERRABLE INITIALLY DEFERRED
);
CREATE INDEX IF NOT EXISTS lc_category_memberships_category_idx ON public.lc_category_memberships(scope,category_id,collection);
ALTER TABLE public.lc_category_memberships ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.lc_category_memberships FROM PUBLIC,anon,authenticated;
GRANT SELECT ON public.lc_category_memberships TO service_role;
REVOKE INSERT,UPDATE,DELETE,TRUNCATE ON public.lc_category_memberships FROM service_role;
CREATE OR REPLACE FUNCTION public.lc_refresh_category_links(p_scope text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
 DELETE FROM public.lc_event_categories WHERE scope=p_scope;
 INSERT INTO public.lc_event_categories(scope,event_id,category_id,membership)
 SELECT e.scope,e.id,e.record->>'category','primary'
 FROM public.lc_events e WHERE e.scope=p_scope;
 INSERT INTO public.lc_event_categories(scope,event_id,category_id,membership)
 SELECT e.scope,e.id,e.record->>'secondaryCategory','secondary'
 FROM public.lc_events e WHERE e.scope=p_scope AND nullif(e.record->>'secondaryCategory','') IS NOT NULL;
 DELETE FROM public.lc_category_memberships WHERE scope=p_scope;
 INSERT INTO public.lc_category_memberships(scope,collection,record_id,category_id)
 SELECT scope,'articles',id,record->>'cat' FROM public.lc_articles WHERE scope=p_scope
 UNION ALL SELECT scope,'organizations',id,record->>'cat' FROM public.lc_organizations WHERE scope=p_scope
 UNION ALL SELECT scope,'opportunities',id,record->>'cat' FROM public.lc_opportunities WHERE scope=p_scope;
END;
$$;
REVOKE ALL ON FUNCTION public.lc_refresh_category_links(text) FROM PUBLIC,anon,authenticated,service_role;
CREATE OR REPLACE FUNCTION public.lc_sync_category_links()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
 IF TG_OP='DELETE' THEN
  DELETE FROM public.lc_event_categories WHERE scope=OLD.scope;
  DELETE FROM public.lc_category_memberships WHERE scope=OLD.scope;
  RETURN OLD;
 END IF;
 IF TG_OP='INSERT' THEN
  PERFORM public.lc_refresh_category_links(NEW.scope);
 ELSIF (NEW.payload#>'{state,content}') IS DISTINCT FROM (OLD.payload#>'{state,content}') THEN
  PERFORM public.lc_refresh_category_links(NEW.scope);
 END IF;
 RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.lc_sync_category_links() FROM PUBLIC,anon,authenticated,service_role;
-- PostgreSQL runs same-event triggers alphabetically: this runs AFTER lc_sync_models.
DROP TRIGGER IF EXISTS zz_lc_category_links ON public.liveceylon_state;
CREATE TRIGGER zz_lc_category_links AFTER INSERT OR UPDATE OF payload OR DELETE ON public.liveceylon_state
 FOR EACH ROW EXECUTE FUNCTION public.lc_sync_category_links();
DO $$ DECLARE r record; BEGIN
 FOR r IN SELECT scope FROM public.liveceylon_state LOOP
  PERFORM public.lc_refresh_category_links(r.scope);
 END LOOP;
END $$;
COMMIT;
