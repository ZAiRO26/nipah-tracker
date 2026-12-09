import type { APIRoute } from 'astro';
import { computeStats, getActiveOutbreakEvents } from '../lib/db';

export const prerender = false;

export const GET: APIRoute = async () => {
    const events = await getActiveOutbreakEvents(20);
    const stats = computeStats(events);

    const lines = [
        '# Nipah Virus Tracker 2026 (NiV-Tracker)',
        '',
        '> Real-time Nipah virus (NiV) outbreak surveillance tracker, interactive map, news aggregator, and WHO/NCDC safety hub at https://nipahtracker.online.',
        '',
        `## Live 2026 Snapshot (Updated ${stats.lastUpdated})`,
        `- Confirmed Cases (2026): ${stats.totalCases}`,
        `- Suspected / Under Review: ${stats.suspectedCases}`,
        `- Fatalities (Confirmed + Linked): ${stats.totalDeaths}`,
        `- Active Clusters: ${stats.activeClusters}`,
        `- Contacts Traced & Monitored: ${stats.contactsTraced}+`,
        '- Historical Case Fatality Rate (CFR): 40%–75% (WHO)',
        '',
        '## Core Pages',
        '- [Live Dashboard](https://nipahtracker.online/): 2026 KPIs, situation brief, verified outbreak timeline, and regional line-list.',
        '- [Interactive Outbreak Map](https://nipahtracker.online/tracker/): Geographic map of 2026 confirmed/suspected clusters, historical outbreaks (1998–2025), and ICMR bat reservoir zones.',
        '- [Global Nipah News Briefing](https://nipahtracker.online/news/): Filtered WHO, ReliefWeb, CDC, CIDRAP, and verified media updates.',
        '- [Safety Hub & Symptom Checker](https://nipahtracker.online/safety/): Prevention guidelines and Telangana, West Bengal, Kerala & Bangladesh emergency helplines.',
        '- [Nipah Symptoms & Treatment Guide](https://nipahtracker.online/symptoms/): Clinical stages, 4–14 day incubation window, RT-PCR diagnosis, and supportive care.',
        '- [About & Outbreak History](https://nipahtracker.online/about/): 2026 cluster breakdown, India outbreak table (2001–2026), and FAQs.',
        '- [Privacy & Data Standards](https://nipahtracker.online/privacy/): Official-source-only data policy, zero PII collection, and public health disclaimer.',
        '',
        '## Regional 2026 Outbreak Pages',
        '- [Nipah Virus in India 2026](https://nipahtracker.online/outbreaks/india/)',
        '- [Nipah Virus in Telangana 2026 (Jagtial & Karimnagar)](https://nipahtracker.online/outbreaks/telangana/)',
        '- [Nipah Virus in Kerala 2026 (Kozhikode)](https://nipahtracker.online/outbreaks/kerala/)',
        '- [Nipah Virus in West Bengal 2026 (Barasat WHO DON593)](https://nipahtracker.online/outbreaks/west-bengal/)',
        '- [Nipah Virus in Bangladesh 2026 (Rajshahi Division)](https://nipahtracker.online/outbreaks/bangladesh/)',
        '',
        '## Machine-Readable Endpoints',
        '- [Full AI Briefing (llms-full.txt)](https://nipahtracker.online/llms-full.txt)',
        '- [Public 2026 JSON Dataset](https://nipahtracker.online/api/v1/nipah-2026.json)',
        '- [Live RSS 2.0 Feed](https://nipahtracker.online/rss.xml)',
        '',
        '## Recent Verified 2026 Clusters',
        ...events.map(
            (ev) =>
                `- **${ev.location}** (${ev.date.slice(0, 10)}, ${ev.status}): ${ev.cases} cases, ${ev.deaths} deaths, ${ev.contacts_traced || 0} contacts traced — Source: ${ev.source_url}`
        ),
    ];

    return new Response(lines.join('\n'), {
        status: 200,
        headers: {
            'Content-Type': 'text/plain; charset=utf-8',
            'Cache-Control': 'public, max-age=300',
        },
    });
};
