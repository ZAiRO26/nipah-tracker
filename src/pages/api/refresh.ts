import type { APIRoute } from 'astro';
import { runLiveIngestion } from '../../lib/ingestion';
import { computeStats, getActiveOutbreakEvents, getSituationBrief } from '../../lib/db';

let lastSyncAt = 0;
const COOLDOWN_MS = 5 * 60 * 1000;

export const POST: APIRoute = async () => {
    const now = Date.now();
    if (now - lastSyncAt < COOLDOWN_MS) {
        const events = await getActiveOutbreakEvents(50);
        const stats = computeStats(events);
        const brief = await getSituationBrief('global', events);
        return new Response(
            JSON.stringify({
                synced: false,
                cached: true,
                retryAfterSeconds: Math.ceil((COOLDOWN_MS - (now - lastSyncAt)) / 1000),
                stats,
                events,
                brief,
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
    }

    lastSyncAt = now;
    const summary = await runLiveIngestion();
    const events = await getActiveOutbreakEvents(50);
    const stats = computeStats(events);
    const brief = await getSituationBrief('global', events);

    return new Response(
        JSON.stringify({
            synced: true,
            summary: {
                outbreaksSaved: summary.outbreaksSaved,
                newsSaved: summary.newsSaved,
                briefsUpdated: summary.briefsUpdated,
                sourcesChecked: summary.sourcesChecked,
            },
            stats,
            events,
            brief,
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
};
