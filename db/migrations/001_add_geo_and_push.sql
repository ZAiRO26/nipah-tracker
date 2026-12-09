CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Extend outbreak_events with geolocation, epidemiology metadata, and source tracking
ALTER TABLE outbreak_events
  ADD COLUMN IF NOT EXISTS country TEXT,
  ADD COLUMN IF NOT EXISTS latitude DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS longitude DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS transmission_route TEXT,
  ADD COLUMN IF NOT EXISTS contacts_traced INT DEFAULT 0,
  ADD COLUMN IF NOT EXISTS source_name TEXT,
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();

-- 2. Consolidate news_articles schema alongside outbreak_events
CREATE TABLE IF NOT EXISTS news_articles (
  id SERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  summary TEXT,
  source_url TEXT UNIQUE NOT NULL,
  published_at TIMESTAMP NOT NULL,
  image_url TEXT,
  source_name TEXT,
  category TEXT DEFAULT 'News',
  confidence_score FLOAT DEFAULT 0.5,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 3. Push notification subscription persistence for FCM tokens
CREATE TABLE IF NOT EXISTS push_subscriptions (
  id SERIAL PRIMARY KEY,
  token TEXT UNIQUE NOT NULL,
  region TEXT DEFAULT 'Global',
  language TEXT DEFAULT 'en',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  last_seen_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_outbreak_events_date_status ON outbreak_events (date DESC, status);
CREATE INDEX IF NOT EXISTS idx_news_articles_published_at ON news_articles (published_at DESC);
