import { useEffect, useState } from 'react';
import { useLanguage } from '../stores/languageStore';
import { translations } from '../i18n/translations';
import type { OutbreakEvent, Stats } from '../types';

interface StatsGridProps {
    initialStats?: Stats;
    initialEvents?: OutbreakEvent[];
}

function summarize(events: OutbreakEvent[]): Stats {
    const confirmed = events.filter((e) => e.status === 'CONFIRMED');
    const suspected = events.filter((e) => e.status === 'SUSPECTED');
    return {
        totalCases: confirmed.reduce((sum, e) => sum + (e.cases || 0), 0),
        suspectedCases: suspected.reduce((sum, e) => sum + (e.cases || 0), 0),
        totalDeaths: events.reduce((sum, e) => sum + (e.deaths || 0), 0),
        activeClusters: new Set(events.map((e) => e.location)).size,
        contactsTraced: events.reduce((sum, e) => sum + (e.contacts_traced || 0), 0),
        lastUpdated: events.length > 0 ? events[0].date : new Date().toISOString(),
    };
}

export default function StatsGrid({ initialStats, initialEvents }: StatsGridProps) {
    const language = useLanguage();
    const t = translations[language].stats || translations['en'].stats;

    const [stats, setStats] = useState<Stats>(() => {
        if (initialStats) return initialStats;
        if (initialEvents) return summarize(initialEvents);
        return {
            totalCases: 0,
            suspectedCases: 0,
            totalDeaths: 0,
            activeClusters: 0,
            contactsTraced: 0,
            lastUpdated: '',
        };
    });
    const [loading, setLoading] = useState(!initialStats && !initialEvents);

    useEffect(() => {
        async function fetchStats() {
            try {
                const res = await fetch('/api/stats');
                if (!res.ok) return;
                const events: OutbreakEvent[] = await res.json();
                if (Array.isArray(events) && events.length > 0) {
                    setStats(summarize(events));
                }
            } catch (err) {
                console.error('Failed to fetch stats', err);
            } finally {
                setLoading(false);
            }
        }
        fetchStats();

        const onRefresh = (e: Event) => {
            const detail = (e as CustomEvent).detail;
            if (detail?.events) {
                setStats(summarize(detail.events));
            }
        };
        window.addEventListener('niv-data-updated', onRefresh);
        return () => window.removeEventListener('niv-data-updated', onRefresh);
    }, []);

    if (loading) {
        return (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-8">
                {[...Array(6)].map((_, i) => (
                    <div key={i} className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm animate-pulse">
                        <div className="h-3 w-20 bg-slate-200 rounded mb-3"></div>
                        <div className="h-8 w-14 bg-slate-200 rounded"></div>
                    </div>
                ))}
            </div>
        );
    }

    const formattedDate = stats.lastUpdated
        ? new Date(stats.lastUpdated).toLocaleDateString('en-GB', {
              timeZone: 'UTC',
              day: '2-digit',
              month: 'short',
              year: 'numeric',
          })
        : t.recent;

    return (
        <section aria-label="2026 Outbreak Key Metrics" className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-8">
            <div className="bg-white p-4 rounded-xl border border-red-200 shadow-sm relative overflow-hidden">
                <p className="text-xs font-bold text-slate-600 uppercase tracking-wider">{t.confirmed}</p>
                <p className="text-3xl font-extrabold text-red-700 mt-1.5">{stats.totalCases}</p>
                <p className="text-xs text-slate-500 mt-1">Lab-confirmed (2026)</p>
            </div>

            <div className="bg-white p-4 rounded-xl border border-amber-200 shadow-sm relative overflow-hidden">
                <p className="text-xs font-bold text-amber-800 uppercase tracking-wider">{t.suspected}</p>
                <p className="text-3xl font-extrabold text-amber-700 mt-1.5">{stats.suspectedCases}</p>
                <p className="text-xs text-slate-500 mt-1">Under investigation</p>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                <p className="text-xs font-bold text-slate-600 uppercase tracking-wider">{t.deaths}</p>
                <p className="text-3xl font-extrabold text-slate-900 mt-1.5">{stats.totalDeaths}</p>
                <p className="text-xs text-slate-500 mt-1">Confirmed + linked</p>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                <p className="text-xs font-bold text-slate-600 uppercase tracking-wider">{t.active_clusters}</p>
                <p className="text-3xl font-extrabold text-cyan-800 mt-1.5">{stats.activeClusters}</p>
                <p className="text-xs text-slate-500 mt-1">India & Bangladesh</p>
            </div>

            <div className="bg-white p-4 rounded-xl border border-cyan-200 shadow-sm">
                <p className="text-xs font-bold text-cyan-900 uppercase tracking-wider">{t.contacts_traced || 'Contacts Traced'}</p>
                <p className="text-3xl font-extrabold text-cyan-700 mt-1.5">{stats.contactsTraced}+</p>
                <p className="text-xs text-slate-500 mt-1">Monitored / isolated</p>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-between">
                <div>
                    <p className="text-xs font-bold text-slate-600 uppercase tracking-wider">{t.cfr}</p>
                    <p className="text-2xl font-extrabold text-slate-900 mt-1">40–75%</p>
                </div>
                <p className="text-xs text-slate-500 mt-1">Sync: {formattedDate}</p>
            </div>
        </section>
    );
}
