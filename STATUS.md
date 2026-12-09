# Project Status: NiV-Tracker

Updated: 2026-12-09 (IndexNow Key & Auto-Ping Committed)
Commit Baseline: `main` (`https://github.com/ZAiRO26/nipah-tracker.git`) — ready to push & run `npx tsx scripts/submit_indexnow.ts`
Live Localhost Preview: `http://localhost:4321` (running)
Production Domain: `https://nipahtracker.online`

## Current State
- **Autonomous Dynamic Severity & AI Brief Engine (`src/lib/briefs.ts`, `002_dynamic_briefs.sql`)**:
  - Added `situation_briefs` table storing live severity (`CRITICAL`, `HIGH`, `MODERATE`, `WATCH`, `LOW`), risk badge, headline, hero summary, situation brief, citizen focus guidance, and advisories for `global`, `india`, `telangana`, `kerala`, `west-bengal`, and `bangladesh`.
  - Every `runLiveIngestion()` cycle (30-min/2-hr Netlify crons or `/api/refresh`) recomputes epidemiological severity from cluster recency/counts/spread and synthesizes grounded plain-language briefs via Groq (`openai/gpt-oss-20b` + auto-discovery fallback) with deterministic DB fallback.
  - Wired live `situation_briefs` into `StatusBanner.tsx` (severity-reactive colors + 3-min client auto-polling), `DynamicSituationSection.tsx`, `index.astro`, `outbreaks/[region].astro`, `/api/events`, `/api/refresh`, `/llms.txt`, and `/llms-full.txt`.
- **2D / 3D Globe Map, Security & Multi-Source Official Feeds**:
  - `MapView.tsx` (`maplibre-gl` 3D Globe / 2D Map + OSM tiles) embedded on `/` and `/tracker`.
  - Official-gated feeds: WHO DON JSON API, WHO Newsroom RSS, PIB India (GoI) RSS, ECDC RSS, CIDRAP `/rss.xml`, US CDC RSS, and NIH PubMed JSON API.
  - Security headers (`middleware.ts`, `netlify.toml`), `/privacy`, Krinok Technologies attribution, hydration-safe 5-language `useLanguage()` (`en`, `te`, `ml`, `bn`, `hi`), `og-image.png`, `/rss.xml`, `/api/v1/nipah-2026.json`, `/llms.txt`.

## Immediate Next Steps
- Commit the new dynamic-brief changes and run `git push origin main` in an interactive terminal (previous background push waited on GitHub credential prompt).
- Verify `DATABASE_URL` and `GROQ_API_KEY` on Netlify and submit `https://nipahtracker.online/sitemap-index.xml` in Google Search Console & Bing Webmaster Tools.
