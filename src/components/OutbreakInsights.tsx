import { useEffect, useState } from 'react';
import type { OutbreakEvent } from '../types';

interface OutbreakInsightsProps {
    initialEvents: OutbreakEvent[];
}

function formatUtcDate(dateStr: string): string {
    try {
        return new Date(dateStr).toLocaleDateString('en-GB', {
            timeZone: 'UTC',
            day: '2-digit',
            month: 'short',
            year: 'numeric',
        });
    } catch {
        return dateStr;
    }
}

export default function OutbreakInsights({ initialEvents }: OutbreakInsightsProps) {
    const [events, setEvents] = useState<OutbreakEvent[]>(initialEvents);
    const [statusFilter, setStatusFilter] = useState<'ALL' | 'CONFIRMED' | 'SUSPECTED'>('ALL');

    useEffect(() => {
        const onRefresh = (e: Event) => {
            const detail = (e as CustomEvent).detail;
            if (Array.isArray(detail?.events)) {
                setEvents(detail.events);
            }
        };
        window.addEventListener('niv-data-updated', onRefresh);
        return () => window.removeEventListener('niv-data-updated', onRefresh);
    }, []);

    const filtered = events.filter((e) => statusFilter === 'ALL' || e.status === statusFilter);
    const maxContacts = Math.max(100, ...events.map((e) => e.contacts_traced || 0));

    return (
        <section aria-label="2026 Regional Breakdown and Verified Outbreak Table" className="mt-8 space-y-6">
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                    <div>
                        <h2 className="text-lg font-bold text-slate-900">2026 Cluster Contact Tracing & Case Load</h2>
                        <p className="text-xs text-slate-600">
                            Comparison of confirmed/suspected cases, fatalities, and quarantined contacts across 2026 clusters.
                        </p>
                    </div>
                    <span className="text-xs font-semibold text-cyan-800 bg-cyan-50 border border-cyan-200 px-2.5 py-1 rounded-full">
                        WHO / MoHFW / IEDCR Verified
                    </span>
                </div>

                <div className="space-y-3">
                    {events.map((ev) => {
                        const contactPct = Math.max(4, Math.round(((ev.contacts_traced || 0) / maxContacts) * 100));
                        return (
                            <div key={ev.id} className="p-3 rounded-lg bg-slate-50 border border-slate-200/80">
                                <div className="flex flex-wrap items-center justify-between gap-2 text-sm mb-1.5">
                                    <div className="font-bold text-slate-900">
                                        {ev.location}
                                        <span className="ml-2 text-xs font-normal text-slate-500">({formatUtcDate(ev.date)})</span>
                                    </div>
                                    <div className="flex items-center gap-3 text-xs font-semibold">
                                        <span className={ev.status === 'CONFIRMED' ? 'text-red-700' : 'text-amber-700'}>
                                            {ev.cases} {ev.status === 'CONFIRMED' ? 'Confirmed' : 'Suspected'}
                                        </span>
                                        <span className="text-slate-700">{ev.deaths} {ev.deaths === 1 ? 'Death' : 'Deaths'}</span>
                                        <span className="text-cyan-800">{ev.contacts_traced || 0} Contacts</span>
                                    </div>
                                </div>
                                <div className="w-full h-2.5 bg-slate-200 rounded-full overflow-hidden" aria-hidden="true">
                                    <div
                                        className={`h-full rounded-full ${ev.status === 'CONFIRMED' ? 'bg-cyan-600' : 'bg-amber-500'}`}
                                        style={{ width: `${contactPct}%` }}
                                    />
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="p-4 sm:p-5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 bg-slate-50">
                    <div>
                        <h2 className="text-lg font-bold text-slate-900">2026 Verified Outbreak Line-List</h2>
                        <p className="text-xs text-slate-600">Tabular surveillance log with transmission vectors and source links.</p>
                    </div>
                    <div className="flex items-center gap-2" role="group" aria-label="Filter outbreak table by status">
                        {(['ALL', 'CONFIRMED', 'SUSPECTED'] as const).map((status) => (
                            <button
                                key={status}
                                type="button"
                                onClick={() => setStatusFilter(status)}
                                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors min-h-[36px] cursor-pointer ${
                                    statusFilter === status
                                        ? 'bg-cyan-700 text-white'
                                        : 'bg-white text-slate-700 border border-slate-300 hover:bg-slate-100'
                                }`}
                            >
                                {status === 'ALL' ? 'All' : status === 'CONFIRMED' ? 'Confirmed' : 'Suspected'}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-sm">
                        <thead>
                            <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-bold text-slate-600 uppercase tracking-wider">
                                <th className="py-3 px-4">Date</th>
                                <th className="py-3 px-4">Location</th>
                                <th className="py-3 px-4">Status</th>
                                <th className="py-3 px-4">Cases</th>
                                <th className="py-3 px-4">Deaths</th>
                                <th className="py-3 px-4">Transmission / Vector</th>
                                <th className="py-3 px-4">Source</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                            {filtered.map((ev) => (
                                <tr key={ev.id} className="hover:bg-slate-50/80">
                                    <td className="py-3 px-4 whitespace-nowrap text-slate-700 font-medium">{formatUtcDate(ev.date)}</td>
                                    <td className="py-3 px-4 font-semibold text-slate-900">
                                        {ev.location}
                                        {ev.country ? <span className="block text-xs font-normal text-slate-500">{ev.country}</span> : null}
                                    </td>
                                    <td className="py-3 px-4">
                                        <span
                                            className={`inline-flex px-2 py-0.5 rounded text-xs font-bold ${
                                                ev.status === 'CONFIRMED' ? 'bg-red-100 text-red-900' : 'bg-amber-100 text-amber-900'
                                            }`}
                                        >
                                            {ev.status}
                                        </span>
                                    </td>
                                    <td className="py-3 px-4 font-bold text-slate-900">{ev.cases}</td>
                                    <td className="py-3 px-4 font-bold text-slate-700">{ev.deaths}</td>
                                    <td className="py-3 px-4 text-xs text-slate-600 max-w-xs">{ev.transmission_route || 'Under investigation'}</td>
                                    <td className="py-3 px-4 whitespace-nowrap">
                                        <a
                                            href={ev.source_url}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="text-xs font-bold text-cyan-700 hover:underline"
                                        >
                                            {ev.source_name || 'Report'} &rarr;
                                        </a>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </section>
    );
}
