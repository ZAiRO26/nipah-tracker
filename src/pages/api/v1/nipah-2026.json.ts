import type { APIRoute } from 'astro';
import { computeStats, getActiveOutbreakEvents } from '../../../lib/db';

export const prerender = false;

export const GET: APIRoute = async () => {
    const events = await getActiveOutbreakEvents(50);
    const stats = computeStats(events);

    return new Response(
        JSON.stringify(
            {
                name: 'Nipah Virus (NiV) 2026 Surveillance Dataset',
                publisher: 'Krinok Technologies',
                canonicalUrl: 'https://nipahtracker.online',
                license: 'https://creativecommons.org/licenses/by/4.0/',
                generatedAt: new Date().toISOString(),
                stats,
                events,
            },
            null,
            2
        ),
        {
            status: 200,
            headers: {
                'Content-Type': 'application/json; charset=utf-8',
                'Access-Control-Allow-Origin': '*',
                'Cache-Control': 'public, max-age=300',
            },
        }
    );
};
