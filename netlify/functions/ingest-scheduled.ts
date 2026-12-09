import { schedule } from '@netlify/functions';
import { runLiveIngestion } from '../../src/lib/ingestion';

const handler = schedule('*/30 * * * *', async () => {
    console.log('[INGEST-SCHEDULED] Running 30-min multi-source Nipah ingestion...');
    const result = await runLiveIngestion();
    console.log('[INGEST-SCHEDULED] Complete:', JSON.stringify(result));
    return { statusCode: 200 };
});

export { handler };
