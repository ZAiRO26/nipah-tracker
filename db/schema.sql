CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS outbreak_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  source_url TEXT UNIQUE NOT NULL,
  date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  location TEXT NOT NULL,
  country TEXT,
  admin_level TEXT CHECK (admin_level IN ('National', 'State', 'District', 'City')),
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  cases INT DEFAULT 0,
  deaths INT DEFAULT 0,
  status TEXT CHECK (status IN ('CONFIRMED', 'SUSPECTED', 'DISCARDED')),
  confidence_score DECIMAL(3,2),
  transmission_route TEXT,
  contacts_traced INT DEFAULT 0,
  source_name TEXT,
  raw_snippet TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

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

CREATE TABLE IF NOT EXISTS push_subscriptions (
  id SERIAL PRIMARY KEY,
  token TEXT UNIQUE NOT NULL,
  region TEXT DEFAULT 'Global',
  language TEXT DEFAULT 'en',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  last_seen_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS situation_briefs (
  region_slug TEXT PRIMARY KEY,
  severity_level TEXT NOT NULL CHECK (severity_level IN ('CRITICAL', 'HIGH', 'MODERATE', 'WATCH', 'LOW')),
  risk_badge TEXT NOT NULL,
  headline TEXT NOT NULL,
  hero_summary TEXT NOT NULL,
  situation_brief TEXT NOT NULL,
  citizen_focus_text TEXT NOT NULL,
  advisories JSONB DEFAULT '[]'::jsonb,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
