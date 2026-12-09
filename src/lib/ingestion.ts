import Parser from 'rss-parser';
import { Client } from 'pg';
import Groq from 'groq-sdk';
import { geocodeLocation } from './geocoder';
import { cleanSourceName } from './db';

const parser = new Parser({ timeout: 10000 });
const NIPAH_KEYWORD_RE = /\b(nipah|niv|henipavirus|pteropus|date palm sap|palm toddy)\b/i;

export interface RawFeedItem {
    title: string;
    link: string;
    content: string;
    pubDate: string;
    sourceName: string;
    sourceTier: 'Official' | 'News' | 'Social';
}

export interface IngestionSummary {
    outbreaksSaved: number;
    newsSaved: number;
    sourcesChecked: number;
    errors: string[];
}

function getEnv(key: string): string | undefined {
    return (typeof import.meta !== 'undefined' && (import.meta as any).env?.[key]) || process.env[key];
}

async function fetchWhoDonApi(): Promise<RawFeedItem[]> {
    try {
        const url =
            "https://www.who.int/api/hubs/diseaseoutbreaknews?$filter=contains(Title,'Nipah')%20or%20contains(Overview,'Nipah')&$orderby=PublicationDate%20desc&$top=8";
        const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
        if (!res.ok) return [];
        const data = (await res.json()) as { value?: Array<any> };
        if (!Array.isArray(data.value)) return [];

        return data.value
            .filter((d) => d.UrlName && d.Title)
            .map((d) => ({
                title: String(d.Title),
                link: `https://www.who.int/emergencies/disease-outbreak-news/item/${d.UrlName}`,
                content: `${d.Title}\n${d.Overview || d.Summary || ''}`.replace(/<[^>]+>/g, ' ').slice(0, 1200),
                pubDate: d.PublicationDate || new Date().toISOString(),
                sourceName: 'WHO DON',
                sourceTier: 'Official' as const,
            }));
    } catch {
        return [];
    }
}

async function fetchReliefWebApi(): Promise<RawFeedItem[]> {
    const appname = getEnv('RELIEFWEB_APPNAME');
    if (!appname) return [];
    try {
        const res = await fetch(`https://api.reliefweb.int/v2/reports?appname=${encodeURIComponent(appname)}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                query: { value: 'Nipah' },
                limit: 8,
                sort: ['date:desc'],
                fields: { include: ['title', 'url', 'date.created', 'source.shortname', 'body'] },
            }),
            signal: AbortSignal.timeout(8000),
        });
        if (!res.ok) return [];
        const data = (await res.json()) as { data?: Array<any> };
        if (!Array.isArray(data.data)) return [];

        return data.data
            .filter((r) => r.fields?.url && r.fields?.title)
            .map((r) => ({
                title: String(r.fields.title),
                link: String(r.fields.url),
                content: `${r.fields.title}\n${String(r.fields.body || '').replace(/<[^>]+>/g, ' ').slice(0, 1000)}`,
                pubDate: r.fields.date?.created || new Date().toISOString(),
                sourceName: r.fields.source?.[0]?.shortname || 'ReliefWeb',
                sourceTier: 'Official' as const,
            }));
    } catch {
        return [];
    }
}

async function fetchPubMedNipahApi(): Promise<RawFeedItem[]> {
    try {
        const searchUrl =
            'https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi?db=pubmed&term=(Nipah+virus[Title])+AND+(2026[dp])&retmode=json&sort=pub+date&retmax=5';
        const searchRes = await fetch(searchUrl, { signal: AbortSignal.timeout(8000) });
        if (!searchRes.ok) return [];
        const searchData = (await searchRes.json()) as { esearchresult?: { idlist?: string[] } };
        const ids = searchData.esearchresult?.idlist || [];
        if (ids.length === 0) return [];

        const sumUrl = `https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esummary.fcgi?db=pubmed&id=${ids.join(',')}&retmode=json`;
        const sumRes = await fetch(sumUrl, { signal: AbortSignal.timeout(8000) });
        if (!sumRes.ok) return [];
        const sumData = (await sumRes.json()) as { result?: Record<string, any> };
        const result = sumData.result || {};

        return ids
            .map((id) => result[id])
            .filter((doc) => doc && doc.title)
            .map((doc) => {
                const rawDate = doc.sortpubdate ? new Date(doc.sortpubdate.replace(/\//g, '-')) : new Date();
                const safeDate = Number.isNaN(rawDate.getTime()) || rawDate.getTime() > Date.now() ? new Date() : rawDate;
                return {
                    title: String(doc.title).replace(/\.$/, ''),
                    link: `https://pubmed.ncbi.nlm.nih.gov/${doc.uid}/`,
                    content: `${doc.title}\nJournal: ${doc.fulljournalname || doc.source || 'PubMed'} (${doc.pubdate || '2026'})`,
                    pubDate: safeDate.toISOString(),
                    sourceName: 'NIH PubMed',
                    sourceTier: 'Official' as const,
                };
            });
    } catch {
        return [];
    }
}

async function fetchRssFeed(
    url: string,
    defaultSource: string,
    sourceTier: 'Official' | 'News' | 'Social',
    maxItems = 8
): Promise<RawFeedItem[]> {
    try {
        const feed = await parser.parseURL(url);
        const items = (feed.items || []).slice(0, maxItems);
        return items
            .filter((item) => item.link && item.title)
            .map((item) => {
                const text = `${item.title}\n${item.contentSnippet || item.content || ''}`.slice(0, 1200);
                return {
                    title: String(item.title),
                    link: String(item.link),
                    content: text,
                    pubDate: item.isoDate || item.pubDate || new Date().toISOString(),
                    sourceName: cleanSourceName(defaultSource, String(item.title)),
                    sourceTier,
                };
            })
            .filter((item) => NIPAH_KEYWORD_RE.test(`${item.title} ${item.content}`));
    } catch {
        return [];
    }
}

const OUTBREAK_PROMPT = `You are a crisis epidemiologist tracking ONLY confirmed or suspected human Nipah virus (NiV) outbreaks.
RULES:
1. Ignore non-Nipah diseases completely (e.g., Ebola, Dengue, Hantavirus, COVID-19).
2. Extract ONLY NEW / FRESH cases or deaths reported in this specific update. Do NOT extract historical totals (e.g., 1998 Malaysia or 2001 Siliguri).
3. If the item is general commentary, research, or a hoax debunk with 0 new cases, return {"events": []}.
4. Never return DISCARDED events; simply omit them.

Return JSON ONLY:
{
  "events": [
    {
      "date": "ISO8601 string",
      "location": "City/District, State (or Division)",
      "country": "India | Bangladesh | Malaysia | Singapore | etc.",
      "admin_level": "National" | "State" | "District" | "City",
      "cases": number,
      "deaths": number,
      "status": "CONFIRMED" | "SUSPECTED",
      "confidence_score": number (0.0 to 1.0),
      "transmission_route": "short phrase or null",
      "contacts_traced": number (0 if unknown),
      "raw_snippet": "1-2 sentence factual quote/summary"
    }
  ]
}`;

const NEWS_PROMPT = `You are a medical news editor for a Nipah Virus surveillance dashboard.
Analyze ONLY articles directly about Nipah virus (NiV). If unrelated, return {"articles": []}.
1. Clean the title (remove trailing " - Publisher" if present).
2. Summarize in 1 crisp factual sentence (max 24 words).
3. Assign category: "Official" (WHO/CDC/Govt/ReliefWeb), "News" (Media), or "Social" (Reddit/Forum).

Return JSON ONLY:
{
  "articles": [
    {
      "title": "string",
      "summary": "string",
      "category": "Official" | "News" | "Social",
      "published_at": "ISO8601 string",
      "confidence_score": number (0.0 to 1.0 relevance to Nipah)
    }
  ]
}`;

const GROQ_CHAT_MODELS = ['openai/gpt-oss-20b', 'openai/gpt-oss-120b', 'qwen/qwen3.8-27b'];
const NON_CHAT_MODEL_RE = /(whisper|orpheus|prompt-guard|safeguard|tts)/i;

async function discoverActiveGroqModels(groq: Groq): Promise<string[]> {
    try {
        const list = await groq.models.list();
        return list.data
            .filter((m) => (m as any).active !== false && !NON_CHAT_MODEL_RE.test(m.id))
            .map((m) => m.id);
    } catch {
        return [];
    }
}

async function callGroqJson(groq: Groq, systemPrompt: string, userPrompt: string): Promise<any> {
    let lastError: unknown;
    const candidates = [...GROQ_CHAT_MODELS];
    let discovered = false;

    for (let i = 0; i < candidates.length; i++) {
        const model = candidates[i];
        try {
            const completion = await groq.chat.completions.create({
                model,
                messages: [
                    { role: 'system', content: systemPrompt },
                    { role: 'user', content: userPrompt },
                ],
                response_format: { type: 'json_object' },
            });
            const raw = completion.choices[0]?.message?.content || '{}';
            const cleaned = raw.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
            return JSON.parse(cleaned);
        } catch (err) {
            lastError = err;
            if (!discovered && i === GROQ_CHAT_MODELS.length - 1) {
                discovered = true;
                const extra = await discoverActiveGroqModels(groq);
                for (const m of extra) {
                    if (!candidates.includes(m)) candidates.push(m);
                }
            }
        }
    }
    throw lastError;
}

export async function runLiveIngestion(): Promise<IngestionSummary> {
    const dbUrl = getEnv('DATABASE_URL');
    const groqKey = getEnv('GROQ_API_KEY');
    const summary: IngestionSummary = { outbreaksSaved: 0, newsSaved: 0, sourcesChecked: 0, errors: [] };

    if (!dbUrl || !groqKey) {
        summary.errors.push('Missing DATABASE_URL or GROQ_API_KEY');
        return summary;
    }

    const db = new Client({ connectionString: dbUrl });
    const groq = new Groq({ apiKey: groqKey });

    try {
        await db.connect();

        const feedBatches = await Promise.all([
            fetchWhoDonApi(),
            fetchReliefWebApi(),
            fetchPubMedNipahApi(),
            fetchRssFeed('https://www.who.int/rss-feeds/news-english.xml', 'WHO News', 'Official', 15),
            fetchRssFeed('https://pib.gov.in/RssMain.aspx?ModId=6&Lang=1&Regid=3', 'PIB India (GoI)', 'Official', 20),
            fetchRssFeed('https://www.cidrap.umn.edu/rss.xml', 'CIDRAP', 'Official', 15),
            fetchRssFeed('https://www.ecdc.europa.eu/en/taxonomy/term/2942/feed', 'ECDC', 'Official', 15),
            fetchRssFeed('https://tools.cdc.gov/api/v2/resources/media/132608.rss', 'US CDC', 'Official', 15),
            fetchRssFeed(
                'https://news.google.com/rss/search?q=%22Nipah+virus%22+(India+OR+Kerala+OR+Telangana+OR+Bengal+OR+Bangladesh)+when:7d&hl=en-IN&gl=IN&ceid=IN:en',
                'Google News India',
                'News',
                10
            ),
            fetchRssFeed(
                'https://news.google.com/rss/search?q=%22Nipah+virus%22+when:7d&hl=en&gl=US&ceid=US:en',
                'Google News Global',
                'News',
                8
            ),
            fetchRssFeed(
                'https://www.reddit.com/r/GlobalHealth/search.rss?q=nipah&restrict_sr=1&sort=new&t=week',
                'r/GlobalHealth',
                'Social',
                5
            ),
        ]);

        summary.sourcesChecked = feedBatches.length;
        const deduped = new Map<string, RawFeedItem>();
        for (const batch of feedBatches) {
            for (const item of batch) {
                if (!deduped.has(item.link)) deduped.set(item.link, item);
            }
        }

        const allItems = Array.from(deduped.values())
            .filter((item) => {
                const t = new Date(item.pubDate).getTime();
                return Number.isNaN(t) || t >= new Date('2025-11-01T00:00:00Z').getTime();
            })
            .slice(0, 20);

        // 1. Sync News Articles
        for (const item of allItems) {
            const exists = await db.query('SELECT id FROM news_articles WHERE source_url = $1', [item.link]);
            if (!exists.rowCount || exists.rowCount === 0) {
                try {
                    const parsed = await callGroqJson(
                        groq,
                        NEWS_PROMPT,
                        `Source: ${item.sourceName} (${item.sourceTier})\nPublished: ${item.pubDate}\nContent: ${item.content}`
                    );
                    const articles = Array.isArray(parsed.articles) ? parsed.articles : [];
                    for (const art of articles) {
                        if (!art.title || (art.confidence_score || 0) < 0.65) continue;
                        const category =
                            item.sourceTier === 'Social' ? 'Social' : item.sourceTier === 'Official' ? 'Official' : art.category || 'News';
                        await db.query(
                            `INSERT INTO news_articles (title, summary, source_url, published_at, source_name, category, confidence_score)
                             VALUES ($1, $2, $3, $4, $5, $6, $7)
                             ON CONFLICT (source_url) DO NOTHING`,
                            [
                                art.title,
                                art.summary || item.content.slice(0, 180),
                                item.link,
                                art.published_at || item.pubDate,
                                cleanSourceName(item.sourceName, item.title),
                                category,
                                art.confidence_score,
                            ]
                        );
                        summary.newsSaved++;
                    }
                } catch (err: any) {
                    // Graceful fallback: item already passed strict NIPAH_KEYWORD_RE pre-filter
                    summary.errors.push(`News LLM fallback used: ${err?.message || 'unknown'}`);
                    const cleanTitle = item.title.replace(/\s+-\s+[^-]+$/, '').trim() || item.title;
                    await db.query(
                        `INSERT INTO news_articles (title, summary, source_url, published_at, source_name, category, confidence_score)
                         VALUES ($1, $2, $3, $4, $5, $6, $7)
                         ON CONFLICT (source_url) DO NOTHING`,
                        [
                            cleanTitle,
                            item.content.replace(/\s+/g, ' ').slice(0, 180),
                            item.link,
                            item.pubDate,
                            cleanSourceName(item.sourceName, item.title),
                            item.sourceTier,
                            0.75,
                        ]
                    );
                    summary.newsSaved++;
                }
            }

            // 2. Extract Outbreak Events strictly from Official health channels (WHO, CDC, ReliefWeb, CIDRAP)
            // Media & social signals stay strictly in news_articles so unverified rumors never alter case metrics.
            if (item.sourceTier !== 'Official') continue;
            const evExists = await db.query('SELECT id FROM outbreak_events WHERE source_url = $1', [item.link]);
            if (evExists.rowCount && evExists.rowCount > 0) continue;

            try {
                const parsed = await callGroqJson(
                    groq,
                    OUTBREAK_PROMPT,
                    `Tier: ${item.sourceTier}\nSource: ${item.sourceName}\nPublished: ${item.pubDate}\nURL: ${item.link}\nContent:\n${item.content}`
                );
                for (const ev of parsed.events || []) {
                    if (!ev.location || !ev.status || ev.status === 'DISCARDED') continue;
                    const status = ev.status === 'CONFIRMED' ? 'CONFIRMED' : 'SUSPECTED';
                    const conf = Number(ev.confidence_score || 0);
                    if (conf < 0.75) continue;

                    const evDate = new Date(ev.date || item.pubDate);
                    if (Number.isNaN(evDate.getTime()) || evDate < new Date('2025-11-01T00:00:00Z')) continue;

                    const geo = await geocodeLocation(ev.location);
                    const country = ev.country || geo?.country || null;

                    // Deduplicate: skip News/Social or overlapping events in same country/region within +-14 days
                    if (item.sourceTier !== 'Official' && country) {
                        const dupeCheck = await db.query(
                            `SELECT id FROM outbreak_events
                             WHERE country = $1
                               AND date BETWEEN ($2::timestamptz - INTERVAL '14 days') AND ($2::timestamptz + INTERVAL '14 days')
                             LIMIT 1`,
                            [country, evDate.toISOString()]
                        );
                        if (dupeCheck.rowCount && dupeCheck.rowCount > 0) continue;
                    }

                    await db.query(
                        `INSERT INTO outbreak_events (
                            source_url, date, location, country, admin_level,
                            latitude, longitude, cases, deaths, status,
                            confidence_score, transmission_route, contacts_traced, source_name, raw_snippet, updated_at
                         ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,NOW())
                         ON CONFLICT (source_url) DO NOTHING`,
                        [
                            item.link,
                            evDate.toISOString(),
                            ev.location,
                            country,
                            ['National', 'State', 'District', 'City'].includes(ev.admin_level) ? ev.admin_level : 'District',
                            geo?.lat ?? null,
                            geo?.lng ?? null,
                            Number(ev.cases || 0),
                            Number(ev.deaths || 0),
                            status,
                            conf,
                            ev.transmission_route || null,
                            Number(ev.contacts_traced || 0),
                            cleanSourceName(item.sourceName, item.title),
                            ev.raw_snippet || item.title,
                        ]
                    );
                    summary.outbreaksSaved++;
                }
            } catch (err: any) {
                summary.errors.push(`Outbreak LLM error: ${err?.message || 'unknown'}`);
            }
        }
    } catch (err: any) {
        summary.errors.push(err?.message || 'Database connection failed');
    } finally {
        await db.end().catch(() => {});
    }

    return summary;
}
