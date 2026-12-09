import Groq from 'groq-sdk';

const GROQ_CHAT_MODELS = ['openai/gpt-oss-20b', 'openai/gpt-oss-120b', 'qwen/qwen3.8-27b'];
const NON_CHAT_MODEL_RE = /(whisper|orpheus|prompt-guard|safeguard|tts)/i;

async function discoverActiveGroqModels(groq: Groq): Promise<string[]> {
    try {
        const list = await groq.models.list();
        return list.data
            .filter((m) => (m as any).active !== false && !NON_CHAT_MODEL_RE.test(m.id))
            .map((m) => m.id);
    } catch {
        return [];
    }
}

export async function callGroqJson(groq: Groq, systemPrompt: string, userPrompt: string): Promise<any> {
    let lastError: unknown;
    const candidates = [...GROQ_CHAT_MODELS];
    let discovered = false;

    for (let i = 0; i < candidates.length; i++) {
        const model = candidates[i];
        try {
            const completion = await groq.chat.completions.create({
                model,
                messages: [
                    { role: 'system', content: systemPrompt },
                    { role: 'user', content: userPrompt },
                ],
                response_format: { type: 'json_object' },
            });
            const raw = completion.choices[0]?.message?.content || '{}';
            const cleaned = raw.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
            return JSON.parse(cleaned);
        } catch (err) {
            lastError = err;
            if (!discovered && i === GROQ_CHAT_MODELS.length - 1) {
                discovered = true;
                const extra = await discoverActiveGroqModels(groq);
                for (const m of extra) {
                    if (!candidates.includes(m)) candidates.push(m);
                }
            }
        }
    }
    throw lastError;
}
