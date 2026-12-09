import type { Client } from 'pg';
import type Groq from 'groq-sdk';
import type { NewsArticle, OutbreakEvent, SeverityLevel, SituationBrief } from '../types';
import { REGION_CONFIGS } from '../data/regions';
import { callGroqJson } from './groq';

/**
 * Deterministic epidemiological severity classification based on recency, active counts, and spread.
 */
export function computeSeverity(events: OutbreakEvent[], nowMs = Date.now()): SeverityLevel {
    if (!events || events.length === 0) return 'LOW';

    const dayMs = 24 * 60 * 60 * 1000;
    const recent14 = events.filter((e) => nowMs - new Date(e.date).getTime() <= 14 * dayMs);
    const recent45 = events.filter((e) => nowMs - new Date(e.date).getTime() <= 45 * dayMs);
    const recent90 = events.filter((e) => nowMs - new Date(e.date).getTime() <= 90 * dayMs);

    const r14Confirmed = recent14
        .filter((e) => e.status === 'CONFIRMED')
        .reduce((s, e) => s + (e.cases || 0), 0);
    const r14Deaths = recent14.reduce((s, e) => s + (e.deaths || 0), 0);
    const r45Cases = recent45.reduce((s, e) => s + (e.cases || 0), 0);
    const r30Countries = new Set(
        events
            .filter((e) => nowMs - new Date(e.date).getTime() <= 30 * dayMs)
            .map((e) => e.country || e.location)
    ).size;

    if (r14Confirmed >= 10 || r14Deaths >= 5 || r30Countries >= 3) return 'CRITICAL';
    if (r14Confirmed >= 1 || r14Deaths >= 1 || r45Cases >= 5) return 'HIGH';
    if (r45Cases >= 1 || recent90.some((e) => e.status === 'CONFIRMED')) return 'MODERATE';
    return 'WATCH';
}

export function buildDeterministicBrief(
    slug: string,
    regionLabel: string,
    events: OutbreakEvent[],
    _news: NewsArticle[] = []
): SituationBrief {
    const severity = computeSeverity(events);
    const confirmed = events.filter((e) => e.status === 'CONFIRMED').reduce((s, e) => s + (e.cases || 0), 0);
    const suspected = events.filter((e) => e.status === 'SUSPECTED').reduce((s, e) => s + (e.cases || 0), 0);
    const deaths = events.reduce((s, e) => s + (e.deaths || 0), 0);
    const contacts = events.reduce((s, e) => s + (e.contacts_traced || 0), 0);
    const latest = events[0];
    const recentPlaces = Array.from(new Set(events.slice(0, 4).map((e) => e.location))).join(', ');

    const severityLabels: Record<SeverityLevel, string> = {
        CRITICAL: 'Critical Multi-Cluster Alert',
        HIGH: 'Active Outbreak Containment',
        MODERATE: 'Heightened Surveillance',
        WATCH: 'Routine Monitoring',
        LOW: 'Low / Contained Status',
    };

    const scopeName = slug === 'global' ? 'South Asia (India & Bangladesh)' : regionLabel;
    const riskBadge = latest
        ? `${severityLabels[severity]} · ${latest.location}`
        : `${severityLabels[severity]} · ${scopeName}`;

    const headline =
        slug === 'global'
            ? severity === 'CRITICAL' || severity === 'HIGH'
                ? 'Active Outbreak Monitoring'
                : severity === 'MODERATE'
                ? 'Elevated Surveillance'
                : 'Routine Surveillance'
            : `Nipah Virus in ${regionLabel} (${severityLabels[severity]})`;

    const heroSummary = latest
        ? `Live official tracking shows ${confirmed} confirmed and ${suspected} suspected Nipah virus (NiV) cases (${deaths} deaths) across ${scopeName}. Most recent development: ${latest.location} (${latest.date.slice(0, 10)}), with ${contacts}+ contacts traced under containment.`
        : `No active 2026 Nipah virus cases currently reported in ${scopeName}. Continuous surveillance across WHO, MoHFW/NCDC, US CDC, and ECDC feeds remains active.`;

    const situationBrief = latest
        ? `Nipah virus (NiV) is a zoonotic paramyxovirus carried by Pteropus fruit bats with a historical case fatality rate of 40% to 75%. In ${scopeName}, official health agencies have verified ${confirmed} confirmed cases, ${suspected} suspected cases, and ${deaths} deaths across ${events.length} tracked cluster entries (${recentPlaces}), with ${contacts}+ contacts monitored. Latest verified notice: ${latest.raw_snippet} No licensed vaccine exists; early isolation and avoiding raw palm sap/toddy remain essential.`
        : `No active human Nipah clusters are currently recorded for ${scopeName}. Routine epidemiological surveillance and bat reservoir monitoring remain active.`;

    const citizenFocus = recentPlaces
        ? `Recent verified activity is centered in ${recentPlaces}. Risk outside active containment districts remains low—follow local health guidance and food hygiene rules.`
        : `No active local transmission reported in ${scopeName}. Continue standard fruit washing and avoid raw palm sap.`;

    const defaultAdvisories =
        slug !== 'global' && REGION_CONFIGS[slug]
            ? REGION_CONFIGS[slug].advisories
            : [
                  'Wash and peel all fruits; discard any fruit showing bat or bird bite marks.',
                  'Do not drink raw date palm sap or unboiled palm toddy in affected districts.',
                  'Seek urgent hospital isolation if fever, severe headache, or confusion occurs within 4–14 days of exposure.',
              ];

    return {
        region_slug: slug,
        severity_level: severity,
        risk_badge: riskBadge,
        headline,
        hero_summary: heroSummary,
        situation_brief: situationBrief,
        citizen_focus_text: citizenFocus,
        advisories: defaultAdvisories,
        updated_at: new Date().toISOString(),
    };
}

const BRIEF_SYSTEM_PROMPT = `You are a senior public health communications officer updating a live Nipah Virus (NiV) surveillance portal.
CRITICAL RULES:
1. Use ONLY the verified numbers, locations, dates, and vectors supplied in the JSON payload. NEVER invent cases, deaths, or locations.
2. Always state confirmed_cases and suspected_cases separately if suspected_cases > 0. NEVER calculate or invent a "current CFR" percentage—cite only the official WHO historical range of 40%–75%.
3. Keep language calm, accurate, non-alarmist, and easy to understand for any region or age.
4. Preserve the exact "severity_level" passed in the input.

Return JSON ONLY:
{
  "risk_badge": "short status pill <= 55 chars (e.g. 'Active Containment · Jagtial, Telangana')",
  "headline": "2-4 word hero status (e.g. 'Active Outbreak Monitoring' or 'Contained / Routine Watch')",
  "hero_summary": "1-2 crisp sentences (max 45 words) summarizing current state and latest cluster",
  "situation_brief": "100-145 word factual epidemiological summary citing active clusters, counts, contacts traced, CFR 40-75%, and key prevention",
  "citizen_focus_text": "1-2 plain sentences (max 35 words) telling families exactly where risk is active right now",
  "advisories": ["3 concise, actionable plain-language safety bullets tailored to the region's transmission vector"]
}`;

function filterEventsForSlug(slug: string, events: OutbreakEvent[]): OutbreakEvent[] {
    if (slug === 'global') return events;
    const cfg = REGION_CONFIGS[slug];
    if (!cfg) return events;
    return events.filter((e) => {
        const hay = `${e.location} ${e.country || ''} ${e.raw_snippet}`.toLowerCase();
        return cfg.matchPatterns.some((p) => hay.includes(p));
    });
}

function filterNewsForSlug(slug: string, news: NewsArticle[]): NewsArticle[] {
    if (slug === 'global') return news.slice(0, 6);
    const cfg = REGION_CONFIGS[slug];
    if (!cfg) return news.slice(0, 6);
    return news
        .filter((n) => {
            const hay = `${n.title} ${n.summary}`.toLowerCase();
            return cfg.matchPatterns.some((p) => hay.includes(p));
        })
        .slice(0, 5);
}

/**
 * Recompute severity and synthesize updated global + regional situation briefs into Postgres.
 */
export async function refreshAllSituationBriefs(db: Client, groq?: Groq): Promise<number> {
    const eventsRes = await db.query(
        `SELECT * FROM outbreak_events
         WHERE status IN ('CONFIRMED', 'SUSPECTED')
           AND date >= '2025-11-01'
         ORDER BY date DESC
         LIMIT 50`
    );
    const newsRes = await db.query(
        `SELECT title, summary, source_name, published_at, category FROM news_articles
         WHERE published_at >= '2025-11-01'
         ORDER BY published_at DESC
         LIMIT 15`
    );

    const events: OutbreakEvent[] = eventsRes.rows.map((r) => ({
        ...r,
        date: r.date ? new Date(r.date).toISOString() : new Date().toISOString(),
        cases: Number(r.cases || 0),
        deaths: Number(r.deaths || 0),
        contacts_traced: Number(r.contacts_traced || 0),
        confidence_score: Number(r.confidence_score || 0),
    }));
    const news: NewsArticle[] = newsRes.rows;

    const slugs = ['global', ...Object.keys(REGION_CONFIGS)];
    let updated = 0;

    for (const slug of slugs) {
        const regionName = slug === 'global' ? 'Global (India & Bangladesh)' : REGION_CONFIGS[slug].name;
        const rEvents = filterEventsForSlug(slug, events);
        const rNews = filterNewsForSlug(slug, news);
        const fallback = buildDeterministicBrief(slug, regionName, rEvents, rNews);

        let brief = fallback;
        if (groq) {
            try {
                const payload = {
                    region: regionName,
                    severity_level: fallback.severity_level,
                    confirmed_cases: rEvents.filter((e) => e.status === 'CONFIRMED').reduce((s, e) => s + e.cases, 0),
                    suspected_cases: rEvents.filter((e) => e.status === 'SUSPECTED').reduce((s, e) => s + e.cases, 0),
                    deaths: rEvents.reduce((s, e) => s + e.deaths, 0),
                    contacts_traced: rEvents.reduce((s, e) => s + (e.contacts_traced || 0), 0),
                    clusters: rEvents.slice(0, 6).map((e) => ({
                        date: e.date.slice(0, 10),
                        location: e.location,
                        status: e.status,
                        cases: e.cases,
                        deaths: e.deaths,
                        contacts_traced: e.contacts_traced || 0,
                        vector: e.transmission_route,
                        summary: e.raw_snippet,
                    })),
                    recent_headlines: rNews.map((n) => `${n.title} (${n.source_name})`),
                };

                const ai = await callGroqJson(groq, BRIEF_SYSTEM_PROMPT, JSON.stringify(payload));
                if (ai?.hero_summary && ai?.situation_brief && ai?.risk_badge) {
                    brief = {
                        region_slug: slug,
                        severity_level: fallback.severity_level,
                        risk_badge: String(ai.risk_badge).slice(0, 80),
                        headline: String(ai.headline || fallback.headline).slice(0, 80),
                        hero_summary: String(ai.hero_summary),
                        situation_brief: String(ai.situation_brief),
                        citizen_focus_text: String(ai.citizen_focus_text || fallback.citizen_focus_text),
                        advisories:
                            Array.isArray(ai.advisories) && ai.advisories.length > 0
                                ? ai.advisories.map((x: any) => String(x)).slice(0, 4)
                                : fallback.advisories,
                        updated_at: new Date().toISOString(),
                    };
                }
            } catch {
                // Keep deterministic fallback brief
            }
        }

        await db.query(
            `INSERT INTO situation_briefs (
                region_slug, severity_level, risk_badge, headline, hero_summary,
                situation_brief, citizen_focus_text, advisories, updated_at
             ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8::jsonb,NOW())
             ON CONFLICT (region_slug) DO UPDATE SET
                severity_level = EXCLUDED.severity_level,
                risk_badge = EXCLUDED.risk_badge,
                headline = EXCLUDED.headline,
                hero_summary = EXCLUDED.hero_summary,
                situation_brief = EXCLUDED.situation_brief,
                citizen_focus_text = EXCLUDED.citizen_focus_text,
                advisories = EXCLUDED.advisories,
                updated_at = NOW()`,
            [
                brief.region_slug,
                brief.severity_level,
                brief.risk_badge,
                brief.headline,
                brief.hero_summary,
                brief.situation_brief,
                brief.citizen_focus_text,
                JSON.stringify(brief.advisories),
            ]
        );
        updated++;
    }

    return updated;
}
