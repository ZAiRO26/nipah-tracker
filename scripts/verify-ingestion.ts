import dotenv from 'dotenv';
dotenv.config();

import Groq from 'groq-sdk';

const SYSTEM_PROMPT = `You are a crisis epidemiologist tracking the 2026 Nipah Virus outbreak.
Extract structured data from the provided news text.
Return JSON ONLY with this schema:
{
  "events": [
    {
      "source_url": "string (original url)",
      "date": "ISO8601 string",
      "location": "string (specific place)",
      "admin_level": "National" | "State" | "District" | "City",
      "cases": number,
      "deaths": number,
      "status": "CONFIRMED" | "SUSPECTED",
      "confidence_score": number,
      "raw_snippet": "string"
    }
  ]
}
If no relevant Nipah cases are found, return { "events": [] }.`;

async function run() {
    console.log('Running Ingestion Verification (Groq + WHO DON API)...');

    if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL missing');
    if (!process.env.GROQ_API_KEY) throw new Error('GROQ_API_KEY missing');

    const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

    console.log('Checking Groq Connection...');
    const models = await groq.models.list();
    const activeChatModels = models.data
        .filter((m) => (m as any).active !== false && !/(whisper|orpheus|prompt-guard|safeguard)/i.test(m.id))
        .map((m) => m.id);
    console.log(`Connected to Groq! Active text/chat models (${activeChatModels.length}): ${activeChatModels.join(', ')}`);

    console.log('Fetching live WHO Disease Outbreak News JSON API...');
    const whoRes = await fetch(
        "https://www.who.int/api/hubs/diseaseoutbreaknews?$filter=contains(Title,'Nipah')%20or%20contains(Overview,'Nipah')&$orderby=PublicationDate%20desc&$top=3"
    );
    if (!whoRes.ok) throw new Error(`WHO API failed with HTTP ${whoRes.status}`);
    const whoData = (await whoRes.json()) as { value?: Array<any> };
    const items = whoData.value || [];
    console.log(`Fetched ${items.length} Nipah DON reports from WHO.`);

    if (items.length > 0) {
        const item = items[0];
        const url = `https://www.who.int/emergencies/disease-outbreak-news/item/${item.UrlName}`;
        const textContent = `${item.Title}\n${String(item.Overview || '').replace(/<[^>]+>/g, ' ').slice(0, 700)}`;
        console.log(`Testing extraction on: ${item.Title}`);

        const completion = await groq.chat.completions.create({
            model: 'openai/gpt-oss-20b',
            messages: [
                { role: 'system', content: SYSTEM_PROMPT },
                { role: 'user', content: `Source URL: ${url}\n\nContent:\n${textContent}` },
            ],
            response_format: { type: 'json_object' },
        });

        const result = JSON.parse(completion.choices[0]?.message?.content || '{}');
        console.log('Groq Extraction Result:', JSON.stringify(result, null, 2));
    }
}

run().catch((err) => {
    console.error('Verification Failed:', err);
    process.exit(1);
});
