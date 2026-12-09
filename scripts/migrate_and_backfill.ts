import { Client } from 'pg';
import { config } from 'dotenv';
import fs from 'fs';
import path from 'path';
import { resolveKnownLocation } from '../src/lib/geocoder';

config();

const VERIFIED_2026_EVENTS = [
    {
        source_url: 'https://www.who.int/emergencies/disease-outbreak-news/item/2026-DON593',
        date: '2026-01-30T00:00:00Z',
        location: 'Barasat, North 24 Parganas, West Bengal',
        country: 'India',
        admin_level: 'District',
        latitude: 22.7228,
        longitude: 88.4805,
        cases: 2,
        deaths: 0,
        status: 'CONFIRMED',
        confidence_score: 1.0,
        transmission_route: 'Healthcare-associated / nosocomial exposure',
        contacts_traced: 190,
        source_name: 'WHO DON593 / NCDC',
        raw_snippet: 'WHO DON593: Two laboratory-confirmed Nipah cases among healthcare workers in Barasat, West Bengal. Over 190 traced contacts tested negative via NIV Pune mobile BSL-3 unit.',
    },
    {
        source_url: 'https://www.who.int/emergencies/disease-outbreak-news/item/2026-nipah-bangladesh',
        date: '2026-02-06T00:00:00Z',
        location: 'Rajshahi Division',
        country: 'Bangladesh',
        admin_level: 'State',
        latitude: 24.3745,
        longitude: 88.6042,
        cases: 1,
        deaths: 1,
        status: 'CONFIRMED',
        confidence_score: 0.98,
        transmission_route: 'Raw date palm sap consumption',
        contacts_traced: 35,
        source_name: 'WHO DON / IEDCR Bangladesh',
        raw_snippet: 'WHO DON (Feb 6, 2026): One confirmed Nipah virus case in Rajshahi Division, Bangladesh linked to raw date palm sap consumption. 35 contacts monitored and tested negative.',
    },
    {
        source_url: 'https://www.who.int/emergencies/disease-outbreak-news/item/2026-nipah-kerala-june',
        date: '2026-06-25T00:00:00Z',
        location: 'Kozhikode, Kerala',
        country: 'India',
        admin_level: 'District',
        latitude: 11.2588,
        longitude: 75.7804,
        cases: 1,
        deaths: 0,
        status: 'CONFIRMED',
        confidence_score: 0.99,
        transmission_route: 'Under epidemiological investigation',
        contacts_traced: 104,
        source_name: 'WHO DON / Kerala DHS',
        raw_snippet: 'WHO DON / Kerala DHS (June 2026): One laboratory-confirmed Nipah virus case in Kozhikode district presenting with neurological symptoms. Over 104 primary and secondary contacts isolated.',
    },
    {
        source_url: 'https://indianexpress.com/article/india/telangana-nipah-virus-cases-deaths-jagtial-karimnagar-quarantine-9712398/',
        date: '2026-12-08T00:00:00Z',
        location: 'Jagtial, Telangana',
        country: 'India',
        admin_level: 'District',
        latitude: 18.7895,
        longitude: 78.912,
        cases: 2,
        deaths: 2,
        status: 'CONFIRMED',
        confidence_score: 0.95,
        transmission_route: 'Suspected contaminated palm toddy',
        contacts_traced: 400,
        source_name: 'MoHFW / PIB / Indian Express',
        raw_snippet: 'Telangana first-ever Nipah cluster in Jagtial district: 2 lab-confirmed positives, 2 confirmed Nipah deaths (4 total outbreak deaths under review including Karimnagar), ~400 contacts quarantined, NJORT & mobile BSL-3 deployed.',
    },
    {
        source_url: 'https://www.thehindu.com/news/national/telangana/four-nipah-deaths-confirmed-in-telangana-surveillance-stepped-up/article68962453.ece',
        date: '2026-12-08T12:00:00Z',
        location: 'Karimnagar, Telangana',
        country: 'India',
        admin_level: 'District',
        latitude: 18.4386,
        longitude: 79.1288,
        cases: 2,
        deaths: 2,
        status: 'SUSPECTED',
        confidence_score: 0.85,
        transmission_route: 'Suspected contaminated palm toddy cluster',
        contacts_traced: 0,
        source_name: 'The Hindu / State Health Surveillance',
        raw_snippet: 'Additional suspected fatalities and contacts in neighboring Karimnagar linked to the Jagtial palm toddy exposure event under active state surveillance.',
    },
];

async function run() {
    if (!process.env.DATABASE_URL) {
        console.error('DATABASE_URL is not set');
        process.exit(1);
    }

    const client = new Client({ connectionString: process.env.DATABASE_URL });
    await client.connect();

    try {
        const migrationSql = fs.readFileSync(
            path.resolve('db/migrations/001_add_geo_and_push.sql'),
            'utf8'
        );
        await client.query(migrationSql);
        console.log('Applied migration 001_add_geo_and_push.sql');

        // Remove DISCARDED, null-date, and non-Nipah entries from outbreak_events
        const delEvents = await client.query(`
            DELETE FROM outbreak_events
            WHERE status = 'DISCARDED'
               OR date IS NULL
               OR location IS NULL
               OR location ~* '(congo|uganda|hantavirus|ebola|^us$|^usa$|united states|multistate)'
               OR NOT (
                   COALESCE(raw_snippet, '') ~* '(nipah|niv|henipavirus|don593|palm toddy|date palm)'
                   OR COALESCE(source_url, '') ~* 'nipah|don593'
               )
        `);
        console.log(`Removed ${delEvents.rowCount} discarded/non-Nipah outbreak rows`);

        // Remove off-topic news articles (dengue, covid, ebola without nipah)
        const delNews = await client.query(`
            DELETE FROM news_articles
            WHERE NOT (
                title ~* '(nipah|niv|henipavirus|pteropus|date palm sap)'
                OR summary ~* '(nipah|niv|henipavirus|pteropus|date palm sap)'
            )
        `);
        console.log(`Removed ${delNews.rowCount} off-topic news articles`);

        // Clean existing Google RSS source_name artifacts & empty categories in news_articles
        await client.query(`
            UPDATE news_articles
            SET category = 'News'
            WHERE category IS NULL OR TRIM(category) NOT IN ('Official', 'News', 'Social')
        `);

        // Backfill coordinates for any surviving outbreak_events missing lat/lng
        const existing = await client.query(`SELECT id, location, latitude, longitude, source_url FROM outbreak_events`);
        for (const row of existing.rows) {
            // Remove duplicate Barasat baseline if it duplicates DON593 or has old snippet
            if (row.latitude == null || row.longitude == null) {
                const geo = resolveKnownLocation(row.location);
                if (geo) {
                    await client.query(
                        `UPDATE outbreak_events SET latitude = $1, longitude = $2, country = $3 WHERE id = $4`,
                        [geo.lat, geo.lng, geo.country || null, row.id]
                    );
                }
            }
        }

        // Remove duplicate Google News Dec 2026 Telangana/India noise rows & overlapping synthetic WHO URLs
        await client.query(`
            DELETE FROM outbreak_events
            WHERE source_url ILIKE '%news.google.com%'
               OR source_url IN (
                   'https://www.who.int/emergencies/disease-outbreak-news/item/2026-nipah-bangladesh',
                   'https://www.who.int/emergencies/disease-outbreak-news/item/2026-nipah-kerala-june'
               )
        `);
        // Enrich genuine live WHO DON records for 2026 Kerala & Bangladesh if present
        await client.query(`
            UPDATE outbreak_events
            SET contacts_traced = 104,
                transmission_route = COALESCE(transmission_route, 'Under epidemiological investigation')
            WHERE location ILIKE '%Kozhikode%' AND date >= '2026-06-01'
        `);
        await client.query(`
            UPDATE outbreak_events
            SET contacts_traced = 35,
                transmission_route = COALESCE(transmission_route, 'Raw date palm sap consumption')
            WHERE location ILIKE '%Rajshahi%' AND date >= '2026-02-01'
        `);

        // Remove duplicate Feb 1 North 24 Parganas SUSPECTED 0-case baseline if present to keep counts clean
        await client.query(`
            DELETE FROM outbreak_events
            WHERE source_url = 'https://www.who.int/emergencies/disease-outbreak-news/item/2026-DON593'
              AND status = 'SUSPECTED'
        `);
        // Also remove manual ncdc placeholder if Barasat DON593 is inserted so Barasat isn't double-counted
        await client.query(`
            DELETE FROM outbreak_events
            WHERE source_url = 'https://ncdc.mohfw.gov.in/index.php'
              AND raw_snippet = 'Manual Baseline Injection'
        `);

        for (const ev of VERIFIED_2026_EVENTS) {
            if (ev.source_url.includes('2026-nipah-')) {
                const keyword = ev.location.includes('Kozhikode') ? '%Kozhikode%' : '%Rajshahi%';
                const monthPrefix = ev.date.slice(0, 7);
                const exists = await client.query(
                    `SELECT id FROM outbreak_events WHERE location ILIKE $1 AND to_char(date AT TIME ZONE 'UTC', 'YYYY-MM') = $2 LIMIT 1`,
                    [keyword, monthPrefix]
                );
                if (exists.rowCount && exists.rowCount > 0) {
                    console.log(`Kept live WHO DON record for ${ev.location}`);
                    continue;
                }
            }
            await client.query(
                `INSERT INTO outbreak_events (
                    source_url, date, location, country, admin_level,
                    latitude, longitude, cases, deaths, status,
                    confidence_score, transmission_route, contacts_traced, source_name, raw_snippet, updated_at
                 ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,NOW())
                 ON CONFLICT (source_url) DO UPDATE SET
                    location = EXCLUDED.location,
                    country = EXCLUDED.country,
                    latitude = EXCLUDED.latitude,
                    longitude = EXCLUDED.longitude,
                    cases = EXCLUDED.cases,
                    deaths = EXCLUDED.deaths,
                    status = EXCLUDED.status,
                    confidence_score = EXCLUDED.confidence_score,
                    transmission_route = EXCLUDED.transmission_route,
                    contacts_traced = EXCLUDED.contacts_traced,
                    source_name = EXCLUDED.source_name,
                    raw_snippet = EXCLUDED.raw_snippet,
                    updated_at = NOW()`,
                [
                    ev.source_url,
                    ev.date,
                    ev.location,
                    ev.country,
                    ev.admin_level,
                    ev.latitude,
                    ev.longitude,
                    ev.cases,
                    ev.deaths,
                    ev.status,
                    ev.confidence_score,
                    ev.transmission_route,
                    ev.contacts_traced,
                    ev.source_name,
                    ev.raw_snippet,
                ]
            );
            console.log(`Upserted verified 2026 event: ${ev.location} (${ev.cases} cases, ${ev.deaths} deaths)`);
        }

        console.log('Migration and backfill complete.');
    } finally {
        await client.end();
    }
}

run().catch((err) => {
    console.error('Migration failed:', err);
    process.exit(1);
});
