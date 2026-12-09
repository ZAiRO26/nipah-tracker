import type { APIRoute } from 'astro';
import { getActiveOutbreakEvents, getNewsArticles } from '../lib/db';

export const prerender = false;

function escapeXml(str: string): string {
    return str
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&apos;');
}

export const GET: APIRoute = async () => {
    const [events, news] = await Promise.all([getActiveOutbreakEvents(20), getNewsArticles(20)]);

    const items = [
        ...events.map((ev) => ({
            title: `[${ev.status}] Nipah Cluster: ${ev.location} (${ev.cases} cases, ${ev.deaths} deaths)`,
            link: `https://nipahtracker.online/tracker/`,
            guid: `https://nipahtracker.online/#event-${ev.id}`,
            pubDate: new Date(ev.date).toUTCString(),
            description: `${ev.raw_snippet} Source: ${ev.source_url}`,
        })),
        ...news.map((n) => ({
            title: n.title,
            link: n.source_url,
            guid: `https://nipahtracker.online/news/#article-${n.id}`,
            pubDate: new Date(n.published_at).toUTCString(),
            description: `${n.summary} (${n.source_name})`,
        })),
    ];

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>Nipah Virus Tracker 2026 (NiV-Tracker) Live Feed</title>
    <link>https://nipahtracker.online/</link>
    <atom:link href="https://nipahtracker.online/rss.xml" rel="self" type="application/rss+xml" />
    <description>Real-time verified 2026 Nipah virus (NiV) outbreak clusters and curated news from WHO DON, ReliefWeb, CDC, and NCDC.</description>
    <language>en-us</language>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
    ${items
        .map(
            (it) => `<item>
      <title>${escapeXml(it.title)}</title>
      <link>${escapeXml(it.link)}</link>
      <guid isPermaLink="false">${escapeXml(it.guid)}</guid>
      <pubDate>${escapeXml(it.pubDate)}</pubDate>
      <description>${escapeXml(it.description)}</description>
    </item>`
        )
        .join('\n    ')}
  </channel>
</rss>`;

    return new Response(xml, {
        status: 200,
        headers: {
            'Content-Type': 'application/rss+xml; charset=utf-8',
            'Cache-Control': 'public, max-age=300',
        },
    });
};
