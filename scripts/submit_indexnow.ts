import { ALL_SITE_URLS, INDEXNOW_KEY, INDEXNOW_KEY_LOCATION, submitIndexNow } from '../src/lib/indexnow';

async function run() {
    console.log(`Checking live key file at ${INDEXNOW_KEY_LOCATION}...`);
    const keyRes = await fetch(INDEXNOW_KEY_LOCATION, { signal: AbortSignal.timeout(8000) });
    const keyText = (await keyRes.text()).trim();

    if (!keyRes.ok || keyText !== INDEXNOW_KEY) {
        console.error(
            `Key file is not live yet (HTTP ${keyRes.status}). Deploy public/${INDEXNOW_KEY}.txt to nipahtracker.online first, then re-run this script.`
        );
        process.exit(1);
    }

    console.log(`Key verified! Submitting ${ALL_SITE_URLS.length} URLs to IndexNow...`);
    const result = await submitIndexNow(ALL_SITE_URLS);
    console.log('IndexNow Response:', JSON.stringify(result, null, 2));
    if (!result.ok) process.exit(1);
}

run().catch((err) => {
    console.error(err);
    process.exit(1);
});
