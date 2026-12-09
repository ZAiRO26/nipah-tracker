import { config } from 'dotenv';
import fs from 'fs';
import path from 'path';
import { Client } from 'pg';
import Groq from 'groq-sdk';
import { refreshAllSituationBriefs } from '../src/lib/briefs';

config();

async function run() {
    if (!process.env.DATABASE_URL) {
        console.error('DATABASE_URL missing');
        process.exit(1);
    }

    const db = new Client({ connectionString: process.env.DATABASE_URL });
    const groq = process.env.GROQ_API_KEY ? new Groq({ apiKey: process.env.GROQ_API_KEY }) : undefined;

    await db.connect();
    try {
        const sql = fs.readFileSync(path.resolve('db/migrations/002_dynamic_briefs.sql'), 'utf8');
        await db.query(sql);
        console.log('Applied migration 002_dynamic_briefs.sql');

        const count = await refreshAllSituationBriefs(db, groq);
        console.log(`Synthesized ${count} dynamic situation briefs (global + regions).`);

        const check = await db.query('SELECT region_slug, severity_level, risk_badge, headline FROM situation_briefs ORDER BY region_slug');
        console.table(check.rows);
    } finally {
        await db.end();
    }
}

run().catch((err) => {
    console.error(err);
    process.exit(1);
});
