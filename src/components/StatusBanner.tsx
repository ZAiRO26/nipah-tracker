import { useEffect, useState } from 'react';
import { useLanguage } from '../stores/languageStore';
import { translations } from '../i18n/translations';
import type { SeverityLevel, SituationBrief } from '../types';
import LiveClock from './LiveClock';

interface StatusBannerProps {
    lastUpdatedIso?: string;
    initialBrief: SituationBrief;
}

const SEVERITY_STYLES: Record<SeverityLevel, { sectionBg: string; badge: string; dot: string; accent: string }> = {
    CRITICAL: {
        sectionBg: 'from-red-50 via-white to-red-100/70 border-red-300',
        badge: 'bg-red-100 border-red-300 text-red-950',
        dot: 'bg-red-600',
        accent: 'text-red-700',
    },
    HIGH: {
        sectionBg: 'from-white via-red-50/40 to-amber-50/50 border-red-200',
        badge: 'bg-red-50 border-red-200 text-red-900',
        dot: 'bg-red-600',
        accent: 'text-red-700',
    },
    MODERATE: {
        sectionBg: 'from-white via-amber-50/40 to-cyan-50/40 border-amber-200',
        badge: 'bg-amber-50 border-amber-300 text-amber-900',
        dot: 'bg-amber-600',
        accent: 'text-amber-700',
    },
    WATCH: {
        sectionBg: 'from-white via-cyan-50/50 to-slate-50 border-cyan-200',
        badge: 'bg-cyan-50 border-cyan-200 text-cyan-900',
        dot: 'bg-cyan-600',
        accent: 'text-cyan-800',
    },
    LOW: {
        sectionBg: 'from-white via-emerald-50/40 to-cyan-50/30 border-emerald-200',
        badge: 'bg-emerald-50 border-emerald-200 text-emerald-900',
        dot: 'bg-emerald-600',
        accent: 'text-emerald-700',
    },
};

export default function StatusBanner({ lastUpdatedIso, initialBrief }: StatusBannerProps) {
    const language = useLanguage();
    const t = translations[language].banner;
    const [brief, setBrief] = useState<SituationBrief>(initialBrief);
    const [latestIso, setLatestIso] = useState<string | undefined>(lastUpdatedIso);
    const [syncing, setSyncing] = useState(false);
    const [syncMessage, setSyncMessage] = useState<string | null>(null);

    useEffect(() => {
        const onRefresh = (e: Event) => {
            const detail = (e as CustomEvent).detail;
            if (detail?.brief) setBrief(detail.brief);
            if (detail?.stats?.lastUpdated) setLatestIso(detail.stats.lastUpdated);
        };
        window.addEventListener('niv-data-updated', onRefresh);

        // Auto-poll live data every 3 minutes so open tabs stay synchronized with the scheduled agent
        const interval = setInterval(async () => {
            try {
                const res = await fetch('/api/events');
                if (!res.ok) return;
                const data = await res.json();
                window.dispatchEvent(new CustomEvent('niv-data-updated', { detail: data }));
            } catch {
                // Silent background retry next cycle
            }
        }, 180_000);

        return () => {
            window.removeEventListener('niv-data-updated', onRefresh);
            clearInterval(interval);
        };
    }, []);

    const style = SEVERITY_STYLES[brief.severity_level] || SEVERITY_STYLES.MODERATE;

    const formattedDbDate = latestIso
        ? new Date(latestIso).toLocaleDateString('en-GB', {
              timeZone: 'UTC',
              day: '2-digit',
              month: 'short',
              year: 'numeric',
          })
        : 'Recent';

    const handleSync = async () => {
        setSyncing(true);
        setSyncMessage(null);
        try {
            const res = await fetch('/api/refresh', { method: 'POST' });
            const data = await res.json();
            if (data.events) {
                window.dispatchEvent(new CustomEvent('niv-data-updated', { detail: data }));
            }
            if (data.cached) {
                setSyncMessage(`Feeds current (next sync in ${Math.ceil((data.retryAfterSeconds || 60) / 60)}m)`);
            } else if (data.summary) {
                setSyncMessage(
                    `Synced ${data.summary.sourcesChecked} sources (+${data.summary.outbreaksSaved} events, +${data.summary.newsSaved} news)`
                );
            }
        } catch {
            setSyncMessage('Unable to sync live feeds right now');
        } finally {
            setSyncing(false);
        }
    };

    return (
        <section
            aria-label="Outbreak Alert Summary"
            className={`mb-6 p-5 sm:p-8 rounded-2xl bg-gradient-to-br border shadow-sm relative overflow-hidden ${style.sectionBg}`}
        >
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full border text-xs font-bold uppercase tracking-wider ${style.badge}`}>
                    <span className={`w-2 h-2 rounded-full animate-pulse ${style.dot}`} aria-hidden="true"></span>
                    <span>{brief.severity_level} · {brief.risk_badge}</span>
                </div>
                <div className="flex items-center gap-2">
                    <span className="text-xs font-medium text-slate-600 bg-white/90 border border-slate-200 px-2.5 py-1 rounded-full">
                        Latest Report: {formattedDbDate}
                    </span>
                    <LiveClock />
                </div>
            </div>

            <div className="max-w-3xl">
                <h1 className="text-2xl sm:text-4xl font-extrabold text-slate-900 tracking-tight mb-3">
                    {t.status}{' '}
                    <span className={style.accent}>
                        {language === 'en' ? brief.headline : t.active_outbreak}
                    </span>
                </h1>
                <p className="text-slate-700 text-sm sm:text-base leading-relaxed mb-5">
                    {language === 'en' ? brief.hero_summary : t.subtitle}
                </p>

                <div className="flex flex-wrap items-center gap-3">
                    <a
                        href="/tracker"
                        className="inline-flex items-center justify-center gap-2 bg-red-600 hover:bg-red-700 text-white font-bold text-sm py-2.5 px-5 rounded-xl transition-colors shadow-sm min-h-[44px] cursor-pointer"
                    >
                        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
                        </svg>
                        {t.view_map}
                    </a>

                    <button
                        type="button"
                        onClick={handleSync}
                        disabled={syncing}
                        className="inline-flex items-center justify-center gap-2 bg-white hover:bg-cyan-50 text-cyan-800 border border-cyan-300 font-semibold text-sm py-2.5 px-4 rounded-xl transition-colors min-h-[44px] cursor-pointer disabled:opacity-60"
                    >
                        <svg className={`w-4 h-4 ${syncing ? 'animate-spin' : ''}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                        </svg>
                        {syncing ? (t.syncing || 'Syncing...') : (t.sync_now || 'Sync Live Feeds')}
                    </button>

                    {syncMessage && (
                        <span className="text-xs font-medium text-cyan-900 bg-cyan-50 border border-cyan-200 px-3 py-1.5 rounded-lg">
                            {syncMessage}
                        </span>
                    )}
                </div>
            </div>
        </section>
    );
}
