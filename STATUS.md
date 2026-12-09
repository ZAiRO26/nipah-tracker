# Project Status: NiV-Tracker

Updated: 2026-12-09 (Pre-Commit & Production Push to origin/main)
Baseline Commit: Pushing new release on `main` (`https://github.com/ZAiRO26/nipah-tracker.git`)
Live Localhost Preview: `http://localhost:4321` (running)
Production Domain: `https://nipahtracker.online`

## Current State
- **2D / 3D Interactive Map on Home & `/tracker` (`src/components/MapView.tsx`)**:
  - Migrated to `maplibre-gl` (`^6.21.0`) with `/maplibre-gl-worker.mjs` in `public/`, OpenStreetMap raster tiles, WebGL **3D Globe** + **2D Map** toggle, **Focus India** / **Global View** controls, layer toggles, 2026 timeline filters, cluster brief drawer, and WebGL fallback.
  - Embedded directly on `/` (`index.astro`) alongside a plain-language 3-step citizen guide.
- **Branding, Security, Privacy & Government-Norm Compliance**:
  - Updated footer and JSON-LD `Organization`/`publisher`/`creator` metadata to **Krinok Technologies**; removed `contact@nipahtracker.online` and the visible `AI / Machine Index (llms.txt)` footer link (while preserving `/llms.txt` + `<link rel="alternate">` in `<head>` for crawlers).
  - Added security headers (`src/middleware.ts` + `netlify.toml`), official-only `outbreak_events` ingestion gate (`src/lib/ingestion.ts`), strict `/api/subscribe` validation, sanitized `/api/refresh`, and `/privacy`.
- **Groq & Live Official Health Feeds**:
  - Updated `src/lib/ingestion.ts` and `scripts/verify-ingestion.ts` to active Groq models (`openai/gpt-oss-20b` -> `openai/gpt-oss-120b` -> `qwen/qwen3.8-27b` + dynamic `groq.models.list()` auto-discovery fallback).
  - Connected verified HTTP-200 official feeds: **WHO DON JSON API** (`/api/hubs/diseaseoutbreaknews`), **WHO Newsroom RSS**, **PIB India (MoHFW/GoI) RSS**, **ECDC RSS**, **CIDRAP `/rss.xml`**, **US CDC RSS**, and **NIH PubMed E-utilities JSON API** (plus optional `RELIEFWEB_APPNAME`), alongside Google News & `r/GlobalHealth` for `/news`. Verified `11` sources checked, `356` curated news articles, `6` official outbreak events.
- **i18n & SEO/GEO**:
  - Added hydration-safe `useLanguage()` hook (`src/stores/languageStore.ts`) supporting `en`, `te` (Telugu), `ml`, `bn`, `hi`.
  - Added regional hubs (`/outbreaks/india`, `/telangana`, `/kerala`, `/west-bengal`, `/bangladesh`), `/symptoms`, `/rss.xml`, `/api/v1/nipah-2026.json`, `/llms.txt`, `/llms-full.txt`, `public/og-image.png`, and `sitemap-0.xml` (12 URLs with `lastmod`).

## Immediate Next Steps
- Approve `git commit` & `git push` to `origin/main` so Netlify deploys the site and restarts the 30-min / 2-hr scheduled curation crons.
- Confirm `DATABASE_URL` and `GROQ_API_KEY` on Netlify, and submit `https://nipahtracker.online/sitemap-index.xml` to Google Search Console & Bing Webmaster Tools.
