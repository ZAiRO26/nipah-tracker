import type { APIRoute } from 'astro';
import { computeStats, getActiveOutbreakEvents, getSituationBrief } from '../../lib/db';

export const GET: APIRoute = async () => {
    const events = await getActiveOutbreakEvents(50);
    const stats = computeStats(events);
    const brief = await getSituationBrief('global', events);

    return new Response(JSON.stringify({ stats, events, brief }), {
        status: 200,
        headers: {
            'Content-Type': 'application/json',
            'Cache-Control': 'public, max-age=60, s-maxage=120',
        },
    });
};
