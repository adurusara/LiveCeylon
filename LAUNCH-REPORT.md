# Release verification — LiveCeylon

- Merged About Us and Services; removed standalone Services HTML. Added permanent redirects for old Services and Competitions URLs.
- Renamed the visible Competitions section to Opportunities; retained the internal collection and generalized the public wording.
- Preserved transparent brand artwork and added contrast modes and opacity settings. Used a white mark with dark edge on edition headers and dark footer surfaces.
- Extended the existing visual editor: stable shelf and navigation keys, more selectable blocks, grid-aware resizing, per-category event ordering, content creation, and direct editor login.
- Added Netlify Functions, persistent Blob storage and compare-and-swap writes. Production storage scope is embedded at build time; previews are isolated. GitHub Actions validates syntax, tests and build.
- Fresh seed remains empty of sample posts. Original local Node server is retained; cloud logic is separately adapted and both paths are tested. No GitHub/Netlify account actions were performed.
- Browser and real Netlify deployment not verified: Chromium blocked navigation by administrator policy; npm registry DNS unavailable. The dependency is pinned but the lockfile must be generated at first network-enabled install. Read README before deploying.

Logo refinement: the homepage dark-blue discovery hero now defaults to a pure white transparent wordmark; light navigation surfaces retain the original colour. Visual-editor mode overrides remain available.
