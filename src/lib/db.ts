import { Client } from 'pg';
import type { NewsArticle, OutbreakEvent, SituationBrief, Stats } from '../types';
import { resolveKnownLocation } from './geocoder';
import { buildDeterministicBrief } from './briefs';
import { REGION_CONFIGS } from '../data/regions';

function getDatabaseUrl(): string | undefined {
    return import.meta.env?.DATABASE_URL || process.env.DATABASE_URL;
}

async function withDbClient<T>(fn: (client: Client) => Promise<T>, fallback: T): Promise<T> {
    const connectionString = getDatabaseUrl();
    if (!connectionString) return fallback;

    const client = new Client({ connectionString });
    try {
        await client.connect();
        return await fn(client);
    } catch (err) {
        console.error('[DB] Query error:', err);
        return fallback;
    } finally {
        await client.end().catch(() => {});
    }
}

function normalizeEvent(row: any): OutbreakEvent {
    const fallbackGeo =
        row.latitude == null || row.longitude == null
            ? resolveKnownLocation(row.location || '')
            : null;
    const lat = row.latitude != null ? Number(row.latitude) : fallbackGeo?.lat;
    const lng = row.longitude != null ? Number(row.longitude) : fallbackGeo?.lng;

    return {
        id: row.id,
        source_url: row.source_url,
        date: row.date ? new Date(row.date).toISOString() : new Date().toISOString(),
        location: row.location,
        country: row.country || fallbackGeo?.country || null,
        admin_level: row.admin_level || 'District',
        latitude: lat ?? null,
        longitude: lng ?? null,
        lat,
        lng,
        cases: Number(row.cases || 0),
        deaths: Number(row.deaths || 0),
        status: row.status,
        confidence_score: Number(row.confidence_score || 0),
        transmission_route: row.transmission_route || null,
        contacts_traced: row.contacts_traced != null ? Number(row.contacts_traced) : null,
        source_name: row.source_name || null,
        raw_snippet: row.raw_snippet || '',
    };
}

/**
 * Fetch verified (CONFIRMED / SUSPECTED) 2025-2026 outbreak events, excluding DISCARDED noise.
 */
export async function getActiveOutbreakEvents(limit = 50): Promise<OutbreakEvent[]> {
    return withDbClient(async (client) => {
        const res = await client.query(
            `SELECT * FROM outbreak_events
             WHERE status IN ('CONFIRMED', 'SUSPECTED')
               AND date >= '2025-11-01'
               AND (
                   COALESCE(raw_snippet, '') ~* '(nipah|niv|henipavirus|don593|palm toddy|date palm)'
                   OR COALESCE(source_url, '') ~* 'nipah|don593'
               )
             ORDER BY date DESC
             LIMIT $1`,
            [limit]
        );
        return res.rows.map(normalizeEvent);
    }, []);
}

/**
 * Compute aggregate dashboard metrics from active outbreak events.
 */
export function computeStats(events: OutbreakEvent[]): Stats {
    const confirmed = events.filter((e) => e.status === 'CONFIRMED');
    const suspected = events.filter((e) => e.status === 'SUSPECTED');
    const totalCases = confirmed.reduce((sum, e) => sum + (e.cases || 0), 0);
    const suspectedCases = suspected.reduce((sum, e) => sum + (e.cases || 0), 0);
    const totalDeaths = events.reduce((sum, e) => sum + (e.deaths || 0), 0);
    const contactsTraced = events.reduce((sum, e) => sum + (e.contacts_traced || 0), 0);
    const activeClusters = new Set(events.map((e) => e.location)).size;
    const latestDate = events.length > 0 ? events[0].date : new Date().toISOString();

    return {
        totalCases,
        suspectedCases,
        totalDeaths,
        activeClusters,
        contactsTraced,
        lastUpdated: latestDate,
    };
}

/**
 * Fetch curated Nipah news articles, cleaning Google RSS feed title artifacts if present.
 */
export async function getNewsArticles(limit = 50): Promise<NewsArticle[]> {
    return withDbClient(async (client) => {
        const res = await client.query(
            `SELECT * FROM news_articles
             WHERE published_at >= '2025-11-01'
               AND (
                 title ~* '(nipah|niv|henipavirus|pteropus|date palm sap)'
                 OR summary ~* '(nipah|niv|henipavirus|pteropus|date palm sap)'
               )
             ORDER BY published_at DESC
             LIMIT $1`,
            [limit]
        );
        return res.rows.map((row) => ({
            id: row.id,
            title: row.title,
            summary: row.summary || '',
            source_url: row.source_url,
            published_at: row.published_at ? new Date(row.published_at).toISOString() : new Date().toISOString(),
            image_url: row.image_url || null,
            source_name: cleanSourceName(row.source_name, row.title),
            category: normalizeCategory(row.category),
            confidence_score: Number(row.confidence_score || 0.5),
        }));
    }, []);
}

export function cleanSourceName(sourceName: string | null | undefined, title: string): string {
    const isGeneric =
        !sourceName ||
        sourceName.toLowerCase().includes('when:7d') ||
        sourceName.toLowerCase().startsWith('google news') ||
        sourceName.trim() === 'Source';

    if (!isGeneric) {
        return sourceName!.trim();
    }
    const parts = title.split(' - ');
    if (parts.length > 1) {
        const publisher = parts[parts.length - 1].trim();
        if (publisher.length > 1 && publisher.length < 45) return publisher;
    }
    return !isGeneric && sourceName ? sourceName.trim() : 'Health Wire';
}

function normalizeCategory(category: string | null | undefined): string {
    if (!category) return 'News';
    const trimmed = category.trim();
    if (trimmed === 'Official' || trimmed === 'News' || trimmed === 'Social') return trimmed;
    return 'News';
}

/**
 * Fetch live synthesized situation brief for a region ('global', 'india', 'telangana', etc.),
 * falling back cleanly to deterministic synthesis from live outbreak events.
 */
export async function getSituationBrief(
    slug: string,
    fallbackEvents: OutbreakEvent[] = []
): Promise<SituationBrief> {
    const regionLabel = slug === 'global' ? 'Global (India & Bangladesh)' : REGION_CONFIGS[slug]?.name || slug;
    const fallback = buildDeterministicBrief(slug, regionLabel, fallbackEvents);

    return withDbClient(async (client) => {
        const res = await client.query('SELECT * FROM situation_briefs WHERE region_slug = $1 LIMIT 1', [slug]);
        if (!res.rows || res.rows.length === 0) return fallback;
        const row = res.rows[0];
        return {
            region_slug: row.region_slug,
            severity_level: row.severity_level,
            risk_badge: row.risk_badge,
            headline: row.headline,
            hero_summary: row.hero_summary,
            situation_brief: row.situation_brief,
            citizen_focus_text: row.citizen_focus_text,
            advisories: Array.isArray(row.advisories) ? row.advisories : fallback.advisories,
            updated_at: row.updated_at ? new Date(row.updated_at).toISOString() : new Date().toISOString(),
        };
    }, fallback);
}

/**
 * Save or update an FCM push subscription token.
 */
export async function savePushSubscription(token: string, region = 'Global', language = 'en'): Promise<boolean> {
    return withDbClient(async (client) => {
        await client.query(
            `INSERT INTO push_subscriptions (token, region, language, last_seen_at)
             VALUES ($1, $2, $3, NOW())
             ON CONFLICT (token)
             DO UPDATE SET region = EXCLUDED.region, language = EXCLUDED.language, last_seen_at = NOW()`,
            [token, region, language]
        );
        return true;
    }, false);
}
