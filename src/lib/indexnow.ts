export const INDEXNOW_HOST = 'nipahtracker.online';
export const INDEXNOW_KEY = '74092a92ffa6c85c7ed2659cc3107651';
export const INDEXNOW_KEY_LOCATION = `https://${INDEXNOW_HOST}/${INDEXNOW_KEY}.txt`;

export const ALL_SITE_URLS = [
    'https://nipahtracker.online/',
    'https://nipahtracker.online/tracker/',
    'https://nipahtracker.online/news/',
    'https://nipahtracker.online/safety/',
    'https://nipahtracker.online/symptoms/',
    'https://nipahtracker.online/about/',
    'https://nipahtracker.online/privacy/',
    'https://nipahtracker.online/outbreaks/india/',
    'https://nipahtracker.online/outbreaks/telangana/',
    'https://nipahtracker.online/outbreaks/kerala/',
    'https://nipahtracker.online/outbreaks/west-bengal/',
    'https://nipahtracker.online/outbreaks/bangladesh/',
];

export async function submitIndexNow(urls: string[] = ALL_SITE_URLS): Promise<{ ok: boolean; status: number; message: string }> {
    try {
        const res = await fetch('https://api.indexnow.org/indexnow', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json; charset=utf-8' },
            body: JSON.stringify({
                host: INDEXNOW_HOST,
                key: INDEXNOW_KEY,
                keyLocation: INDEXNOW_KEY_LOCATION,
                urlList: urls,
            }),
            signal: AbortSignal.timeout(8000),
        });
        const text = await res.text();
        return {
            ok: res.status === 200 || res.status === 202,
            status: res.status,
            message: text || res.statusText,
        };
    } catch (err: any) {
        return { ok: false, status: 0, message: err?.message || 'IndexNow request failed' };
    }
}
