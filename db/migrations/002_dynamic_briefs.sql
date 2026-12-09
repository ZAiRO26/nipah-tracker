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
