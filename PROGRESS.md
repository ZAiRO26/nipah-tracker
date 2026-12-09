# Progress Log: NiV-Tracker

## 2026-12-09 (Part 3) — 3D Globe Map on Home, Security Hardening & Krinok Technologies Branding
- Installed `maplibre-gl` (`^6.21.0`), served `/maplibre-gl-worker.mjs`, switched to OpenStreetMap tiles, and rebuilt `src/components/MapView.tsx` with interactive **3D Globe** / **2D Map** toggle, **Focus India** / **Global View**, layer toggles, timeline filter, cluster brief drawer, and WebGL fallback.
- Embedded `MapView` (`compact={true}`) and a plain-language 3-step citizen guide directly onto `src/pages/index.astro`, and updated `src/pages/tracker.astro`.
- Added security headers (`src/middleware.ts`, `netlify.toml`), restricted `outbreak_events` ingestion to official channels only, hardened `/api/subscribe` & `/api/refresh`, and added `src/pages/privacy.astro`.
- Replaced `useStore(languageStore)` with a hydration-safe `useLanguage()` hook across all React islands so non-English `localStorage` persistence produces 0 hydration errors.
- Updated `Footer.tsx`, `Layout.astro`, `index.astro`, `about.astro`, and `nipah-2026.json.ts` with **Krinok Technologies** attribution and removed `contact@nipahtracker.online` and the visible footer `llms.txt` link.
- Connected and verified live official global & government feeds in `src/lib/ingestion.ts`: WHO DON JSON API, WHO Newsroom RSS, PIB India (Govt of India) RSS, ECDC RSS, CIDRAP `/rss.xml`, US CDC RSS, and NIH PubMed E-utilities JSON API (with future-date clamping); verified `sourcesChecked: 11`, `newsSaved: 6`, `0` errors (`356` news articles total), and passing `tsc --noEmit` + `npm run build`.
- Updated `STATUS.md`, `PROGRESS.md`, and `TASKS.md` ahead of committing and pushing release to `origin/main` for Netlify deployment.
- Verified `npx tsx scripts/verify-ingestion.ts`, `npx tsc --noEmit`, `npm run build`, and live browser rendering (`0` console errors across `/`, `/tracker`, `/privacy`, and persisted Telugu `/symptoms`).

## 2026-12-09 (Part 2) — Regional SEO Hubs, OpenGraph PNG, RSS/JSON Feeds & Telugu
- Generated `public/og-image.png`, added `/outbreaks/[region]` & `/symptoms`, configured `sitemap` `customPages` + `lastmod`, added `/rss.xml` & `/api/v1/nipah-2026.json`, and added Telugu (`te`) localization.

## 2026-12-09 (Part 1) — Audit, Real-Time Pipeline Upgrade, UI Redesign & Core SEO/GEO
- Initialized `STATUS.md`, `PROGRESS.md`, `TASKS.md`, applied migration `001_add_geo_and_push.sql`, cleaned DB, and fixed retired Groq model (`openai/gpt-oss-20b` + fallback).
