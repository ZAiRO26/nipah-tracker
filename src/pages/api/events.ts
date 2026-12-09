import type { APIRoute } from 'astro';
import { computeStats, getActiveOutbreakEvents } from '../../lib/db';

export const GET: APIRoute = async () => {
    const events = await getActiveOutbreakEvents(50);
    const stats = computeStats(events);

    return new Response(JSON.stringify({ stats, events }), {
        status: 200,
        headers: {
            'Content-Type': 'application/json',
            'Cache-Control': 'public, max-age=60, s-maxage=120',
        },
    });
};
