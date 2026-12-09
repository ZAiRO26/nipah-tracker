# Progress Log: NiV-Tracker

## 2026-12-09 (Part 4) — Autonomous Severity Engine & Dynamic Regional Briefs
- Created migration `db/migrations/002_dynamic_briefs.sql` (`situation_briefs` table) and updated `db/schema.sql` & `src/types.ts`.
- Extracted shared Groq JSON helper (`src/lib/groq.ts`) and built `src/lib/briefs.ts` (`computeSeverity`, `buildDeterministicBrief`, `refreshAllSituationBriefs`) wired into `src/lib/ingestion.ts` and `src/lib/db.ts`.
- Built `src/components/DynamicSituationSection.tsx` and updated `StatusBanner.tsx` (severity-reactive colors/badges + 3-minute live polling against `/api/events`), `index.astro`, `outbreaks/[region].astro`, `/api/events`, `/api/refresh`, `/llms.txt`, and `/llms-full.txt`.
- Committed `c8eb5a7` (`main`), verified production live on `https://nipahtracker.online` (`200 OK` on `/llms.txt`, `/sitemap-0.xml`, `/api/events`) and verified `DATABASE_URL` + `GROQ_API_KEY` configured on Netlify.
- Added IndexNow host verification key (`public/74092a92ffa6c85c7ed2659cc3107651.txt`), `src/lib/indexnow.ts`, `scripts/submit_indexnow.ts`, and auto-ping inside `src/lib/ingestion.ts` whenever new outbreaks/news are saved.
- Refined `src/lib/briefs.ts` prompt to always separate confirmed vs. suspected case counts and cite only the official WHO 40%–75% CFR range; re-synthesized all 6 live briefs and verified `tsc --noEmit` + `npm run build` exited `0`.
- Updated `STATUS.md` and `PROGRESS.md` ahead of committing the dynamic-brief release.

## 2026-12-09 (Part 3) — 3D Globe Map on Home, Security Hardening & Krinok Technologies Branding
- Rebuilt `MapView.tsx` with `maplibre-gl` 3D Globe / 2D Map + OpenStreetMap tiles on `/` and `/tracker`, hardened security headers, added `/privacy`, hydration-safe `useLanguage()`, Krinok Technologies branding, and verified 11 live official health feeds.

## 2026-12-09 (Part 1 & 2) — Audit, Pipeline Upgrade, Regional Hubs & SEO/GEO
- Initialized memory files, applied `001_add_geo_and_push.sql`, fixed retired Groq model, added regional hubs `/outbreaks/*`, `/symptoms`, `/rss.xml`, `/api/v1/nipah-2026.json`, `og-image.png`, and Telugu (`te`).
