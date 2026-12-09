import type { APIRoute } from 'astro';
import { savePushSubscription } from '../../lib/db';

const TOKEN_RE = /^[A-Za-z0-9:_-]{20,512}$/;
const ALLOWED_LANGS = new Set(['en', 'ml', 'bn', 'hi', 'te']);

export const POST: APIRoute = async ({ request }) => {
    try {
        const body = await request.json();
        const token = typeof body?.token === 'string' ? body.token.trim() : '';
        const region = typeof body?.region === 'string' ? body.region.replace(/[^a-zA-Z0-9\s-]/g, '').trim().slice(0, 48) || 'Global' : 'Global';
        const rawLang = typeof body?.language === 'string' ? body.language.trim() : 'en';
        const language = ALLOWED_LANGS.has(rawLang) ? rawLang : 'en';

        if (!TOKEN_RE.test(token)) {
            return new Response(JSON.stringify({ ok: false, error: 'Invalid subscription token' }), {
                status: 400,
                headers: { 'Content-Type': 'application/json' },
            });
        }

        const saved = await savePushSubscription(token, region, language);
        return new Response(JSON.stringify({ ok: saved }), {
            status: saved ? 200 : 503,
            headers: { 'Content-Type': 'application/json' },
        });
    } catch {
        return new Response(JSON.stringify({ ok: false, error: 'Invalid request' }), {
            status: 400,
            headers: { 'Content-Type': 'application/json' },
        });
    }
};
