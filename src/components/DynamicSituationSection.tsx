import { useEffect, useState } from 'react';
import type { SituationBrief } from '../types';

interface DynamicSituationProps {
    initialBrief: SituationBrief;
    lastUpdatedIso: string;
}

export default function DynamicSituationSection({ initialBrief, lastUpdatedIso }: DynamicSituationProps) {
    const [brief, setBrief] = useState<SituationBrief>(initialBrief);
    const [latestIso, setLatestIso] = useState(lastUpdatedIso);

    useEffect(() => {
        const onRefresh = (e: Event) => {
            const detail = (e as CustomEvent).detail;
            if (detail?.brief) setBrief(detail.brief);
            if (detail?.stats?.lastUpdated) setLatestIso(detail.stats.lastUpdated);
        };
        window.addEventListener('niv-data-updated', onRefresh);
        return () => window.removeEventListener('niv-data-updated', onRefresh);
    }, []);

    const formattedDate = new Date(latestIso).toLocaleDateString('en-GB', {
        timeZone: 'UTC',
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    });

    return (
        <>
            {/* Plain-Language Citizen Guide for Any Age & Region */}
            <section aria-label="Easy Guide for Families" className="mb-8 grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                    <span className="inline-block text-xs font-bold text-cyan-800 bg-cyan-50 border border-cyan-200 px-2.5 py-0.5 rounded-full mb-2">
                        1. Where Is Risk Active?
                    </span>
                    <h2 className="text-base font-bold text-slate-900 mb-1.5">Current Focus Areas</h2>
                    <p className="text-sm text-slate-600 leading-relaxed">{brief.citizen_focus_text}</p>
                </div>
                <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                    <span className="inline-block text-xs font-bold text-amber-800 bg-amber-50 border border-amber-200 px-2.5 py-0.5 rounded-full mb-2">
                        2. Early Warning Signs
                    </span>
                    <h2 className="text-base font-bold text-slate-900 mb-1.5">What Symptoms To Watch</h2>
                    <p className="text-sm text-slate-600 leading-relaxed">
                        High fever, severe headache, vomiting, cough, or confusion 4–14 days after exposure. If anyone develops sudden drowsiness or trouble breathing, seek hospital care right away.
                    </p>
                </div>
                <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                    <span className="inline-block text-xs font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full mb-2">
                        3. Simple Daily Safety
                    </span>
                    <h2 className="text-base font-bold text-slate-900 mb-1.5">3 Easy Rules to Stay Safe</h2>
                    <p className="text-sm text-slate-600 leading-relaxed">
                        Wash and peel all fruits, never eat bat-bitten fruit or drink raw palm sap/toddy, and wash hands with soap after caring for anyone who is sick.
                    </p>
                </div>
            </section>

            {/* Citable SSR + live-updated summary block for public clarity & search/AI indexing */}
            <section
                aria-label="Nipah Virus Situation Brief"
                className="mb-8 bg-white rounded-xl border border-slate-200 shadow-sm p-5 sm:p-6"
            >
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                    <h2 className="text-lg font-bold text-slate-900">
                        Live Nipah Virus Outbreak Situation Brief
                    </h2>
                    <span className="text-xs font-semibold text-slate-500">
                        Official Sources Only · Severity: {brief.severity_level} · Last Verified: {formattedDate}
                    </span>
                </div>
                <p className="text-sm text-slate-700 leading-relaxed">{brief.situation_brief}</p>
                <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-bold text-slate-500 uppercase tracking-wider mr-1">Regional Hubs:</span>
                    <a href="/outbreaks/telangana" className="px-2.5 py-1 rounded-md bg-red-50 text-red-900 font-semibold border border-red-200 hover:bg-red-100">Telangana 2026</a>
                    <a href="/outbreaks/kerala" className="px-2.5 py-1 rounded-md bg-slate-100 text-slate-800 font-semibold hover:bg-cyan-50 hover:text-cyan-900">Kerala</a>
                    <a href="/outbreaks/west-bengal" className="px-2.5 py-1 rounded-md bg-slate-100 text-slate-800 font-semibold hover:bg-cyan-50 hover:text-cyan-900">West Bengal</a>
                    <a href="/outbreaks/bangladesh" className="px-2.5 py-1 rounded-md bg-slate-100 text-slate-800 font-semibold hover:bg-cyan-50 hover:text-cyan-900">Bangladesh</a>
                    <a href="/outbreaks/india" className="px-2.5 py-1 rounded-md bg-slate-100 text-slate-800 font-semibold hover:bg-cyan-50 hover:text-cyan-900">All India</a>
                    <a href="/symptoms" className="px-2.5 py-1 rounded-md bg-cyan-50 text-cyan-900 font-semibold border border-cyan-200 hover:bg-cyan-100">Symptoms &amp; Treatment</a>
                </div>
            </section>
        </>
    );
}
