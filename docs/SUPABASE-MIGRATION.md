# LiveCeylon Supabase foundation — stage 1

**Do not enable the production switch yet.** This draft does not migrate existing data or implement Google Drive imports. It preserves existing routes, UI and Netlify Blobs behavior by default. No e-Vidusala project is involved.

## Prepared by this change
- Versioned SQL matching the already manually created state table, RLS enabled and direct anonymous/authenticated grants revoked.
- Server-only Supabase REST adapter using the secret key in the apikey header, atomic revision-filtered writes, private JPEG storage with production-scoped paths.
- Opt-in production wiring; previews remain on their own Blobs namespaces. Existing admin password/cookie authentication remains unchanged.
- Mock adapter tests; a real Supabase integration test and full live data migration are still required.

## Required before production activation
1. Confirm the existing state table structure and private liveceylon-media bucket in the LiveCeylon Supabase project. Use the Storage dashboard/API for bucket changes; never mutate object metadata directly.
2. Check the production function-only SUPABASE_URL and SUPABASE_SECRET_KEY. Never commit or print them.
3. Build a server-side migration tool. Freeze all old production writes during the final copy (including older deployment URLs), back up the complete site-state and every media object, copy the payload to scope production with version 1, and copy media to production/<original JPEG filename>. Retain stable IDs/URLs and compare data counts, hashes and revisions. Invalidate old sessions safely and preserve moderation and rate-limit behavior. If no blob state exists, initialize only after verifying the absence of live edits.
4. Test against an isolated non-production Supabase project, including denied public access, missing state, write conflicts, authentication, images and all publishing flows. Add secure Google Drive ingestion with source metadata and image validation, then relational content tables and migration while preserving the API contract. The existing JPEG upload limit is unchanged.
5. Only after owner review, verified copy and successful tests, enable LIVECEYLON_STORAGE_BACKEND=supabase in production Functions scope and deploy. It is deliberately absent by default. Missing state fails closed; no silent fallback. Do not switch back to stale Blobs after new Supabase writes without exporting and reconciling changes.
6. Keep automatic production SQL deployments disabled until manually applied migrations are reconciled and reviewed. Do not merge this draft as a finished migration.

The existing /health endpoint reports function liveness only, not Supabase readiness. Existing media routes preserve current behavior; draft-image access control needs explicit review before production activation.
