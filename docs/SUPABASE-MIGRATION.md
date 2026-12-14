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

## Stage 2 — external image importing and private read models

Existing image URL fields now import newly pasted public HTTPS direct-image links and public Google Drive file shares before saving. JPEG, PNG, WebP, GIF (first frame), AVIF are converted to JPEG (max 2.5 MB); 50 MiB original download cap, 25 megapixel cap, IPv4 public hosts only, validated redirects, no SVG/HTML, private addresses, login-protected or hotlink-blocked hosts. Original source URL and dimensions/size are stored in mediaAssets and mirrored into lc_media_assets when Supabase is active. Only import images you are allowed to publish. Existing remote URLs are retained until replaced; local uploads still work. Imports can leave unreferenced files if a later record save fails; cleanup is not automated. Layout-only picture picker remains local upload. Local Node server is not yet wired to the import route.

The second SQL migration creates private indexed per-collection tables with stable IDs and transactional projections of the current compatibility state. The state remains authoritative; these are not independently writable fully normalized tables. Apply before initial state import; it fails transactionally if state exists. Session and moderation state remain private. Migration utility, isolated Supabase verification, draft media gating and production activation remain pending.

## Stage 3 — backup/copy utility (review before use)

scripts/migrate-supabase.mjs uses the confirmed LiveCeylon Netlify site and Supabase project, never e-Vidusala. It runs on a trusted workstation, not via an exposed web endpoint. Supply NETLIFY_AUTH_TOKEN, SUPABASE_URL and SUPABASE_SECRET_KEY using a secure local environment; never send them in chat or commit them. Use an absolute private directory outside the repository for the backup. Run backup first (no writes), verify and preserve the manifest and state, freeze every old production writer, then repeat backup to a new directory. The copy command requires explicit maintenance confirmation, refuses an existing destination row, validates source state, file hashes and image references, inserts state only after verifying images, and invalidates old admin sessions. Source is not deleted or edited. If the source state does not exist it refuses to seed; investigate and initialize explicitly. A failed copy may leave unreferenced destination objects; identical files can be verified on retry. A successful copy is not proof of live cutover; verify row counts, API and images, and maintain write freeze until the controlled switch. This utility has not been tested with real production credentials. The local Node publishing server now accepts the same public image import route with local disk storage; Supabase remains the Netlify backend target.
