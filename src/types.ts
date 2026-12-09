export enum OutbreakStatus {
    CONFIRMED = 'CONFIRMED',
    SUSPECTED = 'SUSPECTED',
    DISCARDED = 'DISCARDED'
}

export interface OutbreakEvent {
    id: string;
    source_url: string;
    date: string;
    location: string;
    country?: string | null;
    admin_level: string;
    latitude?: number | null;
    longitude?: number | null;
    lat?: number;
    lng?: number;
    cases: number;
    deaths: number;
    status: OutbreakStatus | 'CONFIRMED' | 'SUSPECTED' | 'DISCARDED';
    confidence_score: number;
    transmission_route?: string | null;
    contacts_traced?: number | null;
    source_name?: string | null;
    raw_snippet: string;
}

export interface NewsArticle {
    id: number;
    title: string;
    summary: string;
    source_url: string;
    published_at: string;
    image_url?: string | null;
    source_name: string;
    category: string;
    confidence_score: number;
}

export type SeverityLevel = 'CRITICAL' | 'HIGH' | 'MODERATE' | 'WATCH' | 'LOW';

export interface SituationBrief {
    region_slug: string;
    severity_level: SeverityLevel;
    risk_badge: string;
    headline: string;
    hero_summary: string;
    situation_brief: string;
    citizen_focus_text: string;
    advisories: string[];
    updated_at: string;
}

export interface Stats {
    totalCases: number;
    suspectedCases: number;
    totalDeaths: number;
    activeClusters: number;
    contactsTraced: number;
    lastUpdated: string;
}
