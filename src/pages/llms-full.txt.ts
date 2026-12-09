import type { APIRoute } from 'astro';
import { computeStats, getActiveOutbreakEvents, getNewsArticles, getSituationBrief } from '../lib/db';

export const prerender = false;

export const GET: APIRoute = async () => {
    const [events, news] = await Promise.all([getActiveOutbreakEvents(50), getNewsArticles(15)]);
    const stats = computeStats(events);
    const brief = await getSituationBrief('global', events);

    const sections = [
        '# Nipah Virus Tracker 2026 — Full Surveillance Context (llms-full.txt)',
        'Canonical URL: https://nipahtracker.online',
        'Open JSON Dataset: https://nipahtracker.online/api/v1/nipah-2026.json',
        'RSS Feed: https://nipahtracker.online/rss.xml',
        `Severity Level: ${brief.severity_level} (${brief.risk_badge})`,
        `Last Updated: ${brief.updated_at}`,
        '',
        '## Live Situation Brief',
        brief.situation_brief,
        '',
        '## 1. Aggregate 2026 Outbreak Metrics',
        `- Confirmed Cases: ${stats.totalCases}`,
        `- Suspected Cases: ${stats.suspectedCases}`,
        `- Deaths (Confirmed + Linked): ${stats.totalDeaths}`,
        `- Active Clusters: ${stats.activeClusters}`,
        `- Contacts Traced: ${stats.contactsTraced}+`,
        '',
        '## 2. Regional Outbreak Hubs',
        '- India Overview: https://nipahtracker.online/outbreaks/india/',
        '- Telangana (Jagtial & Karimnagar, Dec 2026): https://nipahtracker.online/outbreaks/telangana/',
        '- Kerala (Kozhikode, Jun 2026): https://nipahtracker.online/outbreaks/kerala/',
        '- West Bengal (Barasat, Jan 2026): https://nipahtracker.online/outbreaks/west-bengal/',
        '- Bangladesh (Rajshahi, Feb 2026): https://nipahtracker.online/outbreaks/bangladesh/',
        '- Clinical Symptoms & Treatment: https://nipahtracker.online/symptoms/',
        '',
        '## 3. 2026 Outbreak Line-List',
        ...events.map(
            (ev) =>
                `### ${ev.location} (${ev.country || 'South Asia'}) — ${ev.status}\n- Date: ${ev.date.slice(0, 10)}\n- Cases: ${ev.cases} | Deaths: ${ev.deaths} | Contacts Traced: ${ev.contacts_traced || 0}\n- Transmission Vector: ${ev.transmission_route || 'Under investigation'}\n- Summary: ${ev.raw_snippet}\n- Source (${ev.source_name || 'Primary'}): ${ev.source_url}\n`
        ),
        '## 4. Recent Curated News Headlines',
        ...news.map(
            (art) =>
                `- [${art.published_at.slice(0, 10)}] [${art.category}] ${art.title} (${art.source_name}) — ${art.summary} (${art.source_url})`
        ),
        '',
        '## 5. Emergency Helplines & Prevention',
        '- Telangana State Health: 104 / Ambulance: 108',
        '- West Bengal Health Crisis Line: 033-2333-0180 / 98747-08858',
        '- Kerala Disha / Kozhikode Control Room: 1056 / 0495-2381000',
        '- Bangladesh IEDCR Surveillance Hotline: 10655 / +880 1944-333222',
        '- Prevention: Avoid raw date palm sap/toddy, wash and peel fruits, discard bat-bitten produce, use N95 & barrier nursing around suspected cases.',
    ];

    return new Response(sections.join('\n'), {
        status: 200,
        headers: {
            'Content-Type': 'text/plain; charset=utf-8',
            'Cache-Control': 'public, max-age=300',
        },
    });
};
