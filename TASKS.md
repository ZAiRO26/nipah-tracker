# Tasks: NiV-Tracker

## Completed (2026-12-09)
- [x] Initialize `STATUS.md`, `PROGRESS.md`, `TASKS.md`
- [x] Database migration `001_add_geo_and_push.sql` + cleanup + verified 2026 cluster backfill
- [x] Fix Groq `model_not_found` outage and build multi-source official-gated ingestion (`WHO DON API`, `ReliefWeb API v2`, RSS feeds) + `/api/refresh` + `/api/subscribe`
- [x] Build unified `maplibre-gl` 3D Globe / 2D Map on Home (`/`) and `/tracker`
- [x] Add security headers (`middleware.ts` + `netlify.toml`), API validation/sanitization, and `/privacy` page
- [x] Add regional SEO pages (`/outbreaks/india`, `/telangana`, `/kerala`, `/west-bengal`, `/bangladesh`), `/symptoms`, `/rss.xml`, `/api/v1/nipah-2026.json`, `/llms.txt`, `og-image.png`, and Telugu (`te`)
- [x] Fix post-hydration `languageStore.ts` sync; verify `tsc --noEmit` and `npm run build`
- [x] Build autonomous dynamic severity engine & AI-synthesized global/regional `situation_briefs` (`002_dynamic_briefs.sql`, `briefs.ts`, 3-min client auto-polling)

## Open / Production Launch Checklist (Requires User Action / Approval)
- [ ] **Commit & Push**: Commit dynamic-brief updates and run `git push origin main` in an interactive terminal (GitHub credential prompt blocked background push).
- [ ] **Netlify Env Check**: Confirm `DATABASE_URL` and `GROQ_API_KEY` are set in Netlify Environment Variables.
- [ ] **Search Console & Bing**: Submit `https://nipahtracker.online/sitemap-index.xml` in Google Search Console and Bing Webmaster Tools.
- [ ] **Optional Server-Side FCM Dispatch**: Add `firebase-admin` push dispatch in `src/lib/ingestion.ts` (needs `FIREBASE_SERVICE_ACCOUNT`).
