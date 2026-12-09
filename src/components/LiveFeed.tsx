import { useEffect, useState } from 'react';
import type { OutbreakEvent } from '../types';

interface LiveFeedProps {
    initialEvents?: OutbreakEvent[];
}

function formatUtcDate(dateStr: string): string {
    try {
        const d = new Date(dateStr);
        if (Number.isNaN(d.getTime()) || d.getFullYear() < 2024) return 'Recent Update';
        return d.toLocaleDateString('en-GB', {
            timeZone: 'UTC',
            month: 'short',
            day: '2-digit',
            year: 'numeric',
        });
    } catch {
        return 'Recent Update';
    }
}

export default function LiveFeed({ initialEvents }: LiveFeedProps) {
    const [events, setEvents] = useState<OutbreakEvent[]>(initialEvents || []);
    const [loading, setLoading] = useState(!initialEvents);

    useEffect(() => {
        async function fetchEvents() {
            try {
                const res = await fetch('/api/stats');
                if (!res.ok) return;
                const data: OutbreakEvent[] = await res.json();
                if (Array.isArray(data)) {
                    setEvents(data);
                }
            } catch (err) {
                console.error(err);
            } finally {
                setLoading(false);
            }
        }
        fetchEvents();

        const onRefresh = (e: Event) => {
            const detail = (e as CustomEvent).detail;
            if (Array.isArray(detail?.events)) {
                setEvents(detail.events);
            }
        };
        window.addEventListener('niv-data-updated', onRefresh);
        return () => window.removeEventListener('niv-data-updated', onRefresh);
    }, []);

    if (loading) {
        return (
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
                <h2 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
                    <span className="w-2.5 h-2.5 bg-red-600 rounded-full animate-pulse" aria-hidden="true"></span>
                    Live Outbreak Updates
                </h2>
                <div className="space-y-5">
                    {[...Array(3)].map((_, i) => (
                        <div key={i} className="animate-pulse">
                            <div className="h-4 bg-slate-200 rounded w-1/4 mb-2"></div>
                            <div className="h-4 bg-slate-200 rounded w-3/4"></div>
                        </div>
                    ))}
                </div>
            </div>
        );
    }

    return (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col h-full">
            <div className="p-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
                <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                    <span className="relative flex h-2.5 w-2.5" aria-hidden="true">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-500 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-red-600"></span>
                    </span>
                    Verified Outbreak Timeline
                </h2>
                <span className="text-xs font-semibold text-slate-500">{events.length} Reports</span>
            </div>

            <div className="overflow-y-auto p-4 sm:p-5 space-y-5 max-h-[540px]">
                {events.length === 0 ? (
                    <div className="text-center text-slate-600 py-8">No verified Nipah events recorded yet.</div>
                ) : (
                    events.map((event) => (
                        <article
                            key={event.id}
                            className="relative pl-5 pb-5 border-l-2 border-slate-200 last:pb-0"
                        >
                            <div
                                className={`absolute -left-[7px] top-1 h-3 w-3 rounded-full border-2 border-white ${
                                    event.status === 'CONFIRMED' ? 'bg-red-600' : 'bg-amber-500'
                                }`}
                                aria-hidden="true"
                            ></div>

                            <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                                <time dateTime={event.date} className="text-xs font-semibold text-slate-600 uppercase tracking-wider">
                                    {formatUtcDate(event.date)}
                                </time>
                                <div className="flex items-center gap-2">
                                    {event.source_name && (
                                        <span className="text-[11px] font-semibold text-cyan-800 bg-cyan-50 border border-cyan-200 px-2 py-0.5 rounded">
                                            {event.source_name}
                                        </span>
                                    )}
                                    <span
                                        className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-bold ${
                                            event.status === 'CONFIRMED'
                                                ? 'bg-red-100 text-red-900'
                                                : 'bg-amber-100 text-amber-900'
                                        }`}
                                    >
                                        {event.status}
                                    </span>
                                </div>
                            </div>

                            <h3 className="text-base font-bold text-slate-900 mb-1">
                                {event.location}
                                {event.country ? <span className="text-slate-500 font-medium"> · {event.country}</span> : null}
                            </h3>

                            <p className="text-sm text-slate-700 leading-relaxed mb-2.5">
                                {event.raw_snippet || `Reported ${event.cases} cases and ${event.deaths} deaths.`}
                            </p>

                            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                                <div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-slate-700">
                                    <span>Cases: {event.cases}</span>
                                    <span>Deaths: {event.deaths}</span>
                                    {event.contacts_traced ? <span>Contacts Traced: {event.contacts_traced}+</span> : null}
                                    {event.transmission_route ? (
                                        <span className="text-slate-600 font-normal">Vector: {event.transmission_route}</span>
                                    ) : null}
                                </div>
                                {event.source_url && (
                                    <a
                                        href={event.source_url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex items-center text-xs font-bold text-cyan-700 hover:text-cyan-900 hover:underline min-h-[36px] px-1"
                                    >
                                        Primary Source &rarr;
                                    </a>
                                )}
                            </div>
                        </article>
                    ))
                )}
            </div>
        </div>
    );
}
