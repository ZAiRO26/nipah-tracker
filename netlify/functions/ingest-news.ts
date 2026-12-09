import { schedule } from '@netlify/functions';
import { runLiveIngestion } from '../../src/lib/ingestion';

const handler = schedule('0 */2 * * *', async () => {
    console.log('[NEWS-INGEST] Running 2-hour multi-source Nipah news sync...');
    const result = await runLiveIngestion();
    console.log('[NEWS-INGEST] Complete:', JSON.stringify(result));
    return { statusCode: 200 };
});

export { handler };
