import { useState } from 'react';
import { useLanguage } from '../stores/languageStore';
import { translations } from '../i18n/translations';
import type { NewsArticle } from '../types';

function formatUtcDate(iso: string): string {
    try {
        return new Date(iso).toLocaleDateString('en-GB', {
            timeZone: 'UTC',
            day: '2-digit',
            month: 'short',
            year: 'numeric',
        });
    } catch {
        return '';
    }
}

export default function NewsGrid({ initialArticles }: { initialArticles: NewsArticle[] }) {
    const language = useLanguage();
    const t = translations[language].news;
    const [filter, setFilter] = useState('All');
    const [search, setSearch] = useState('');
    const [syncing, setSyncing] = useState(false);

    const getLabel = (cat: string) => {
        if (cat === 'All') return t.all;
        if (cat === 'Official') return t.official;
        if (cat === 'News') return (t as any).news_tab || 'News';
        if (cat === 'Social') return t.social;
        return cat;
    };

    const handleSync = async () => {
        setSyncing(true);
        try {
            await fetch('/api/refresh', { method: 'POST' });
            window.location.reload();
        } catch {
            setSyncing(false);
        }
    };

    const filtered = initialArticles.filter((a) => {
        const matchesCat = filter === 'All' || a.category === filter;
        const q = search.trim().toLowerCase();
        const matchesQuery =
            !q ||
            a.title.toLowerCase().includes(q) ||
            (a.summary || '').toLowerCase().includes(q) ||
            (a.source_name || '').toLowerCase().includes(q);
        return matchesCat && matchesQuery;
    });

    return (
        <div>
            <div className="flex flex-wrap items-center gap-2 mb-6">
                {['All', 'Official', 'News', 'Social'].map((cat) => (
                    <button
                        key={cat}
                        type="button"
                        onClick={() => setFilter(cat)}
                        className={`px-4 py-2 rounded-full text-sm font-bold transition-colors min-h-[44px] cursor-pointer ${
                            filter === cat
                                ? 'bg-cyan-700 text-white shadow-sm'
                                : 'bg-white text-slate-700 border border-slate-300 hover:bg-slate-50'
                        }`}
                    >
                        {getLabel(cat)}
                    </button>
                ))}

                <input
                    id="news-filter"
                    name="newsFilter"
                    type="search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Filter by state, WHO, source..."
                    aria-label="Filter Nipah news"
                    className="ml-auto px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-sm text-slate-900 min-h-[44px] w-full sm:w-64"
                />

                <button
                    type="button"
                    onClick={handleSync}
                    disabled={syncing}
                    className="px-4 py-2 rounded-xl border border-cyan-300 bg-white text-cyan-800 hover:bg-cyan-50 transition-colors text-sm font-semibold inline-flex items-center gap-2 min-h-[44px] cursor-pointer disabled:opacity-60"
                >
                    <svg className={`w-4 h-4 ${syncing ? 'animate-spin' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                    </svg>
                    {syncing ? 'Syncing...' : t.refresh}
                </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {filtered.map((article) => {
                    const cat = article.category || 'News';
                    return (
                        <a
                            key={article.id}
                            href={article.source_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="group bg-white rounded-xl border border-slate-200 shadow-sm hover:shadow-md hover:border-cyan-300 transition-all overflow-hidden flex flex-col h-full"
                        >
                            <div className="p-5 flex flex-col flex-1">
                                <div className="flex justify-between items-start gap-2 mb-3">
                                    <span
                                        className={`text-xs font-bold px-2.5 py-0.5 rounded uppercase tracking-wider ${
                                            cat === 'Official'
                                                ? 'bg-cyan-100 text-cyan-900'
                                                : cat === 'Social'
                                                ? 'bg-amber-100 text-amber-900'
                                                : 'bg-slate-100 text-slate-800'
                                        }`}
                                    >
                                        {cat}
                                    </span>
                                    <time dateTime={article.published_at} className="text-xs font-medium text-slate-500">
                                        {formatUtcDate(article.published_at)}
                                    </time>
                                </div>

                                <h3 className="font-bold text-slate-900 mb-2 group-hover:text-cyan-800 transition-colors line-clamp-2">
                                    {article.title}
                                </h3>

                                <p className="text-sm text-slate-600 mb-4 flex-1 line-clamp-3">
                                    {article.summary}
                                </p>

                                <div className="flex items-center justify-between text-xs text-slate-600 font-semibold pt-3 border-t border-slate-100 mt-auto">
                                    <span className="truncate max-w-[180px]">{article.source_name || 'Health Wire'}</span>
                                    <span className="text-cyan-700 group-hover:underline">Read Source &rarr;</span>
                                </div>
                            </div>
                        </a>
                    );
                })}
            </div>

            {filtered.length === 0 && (
                <div className="text-center py-12 bg-white rounded-xl border border-dashed border-slate-300">
                    <p className="text-slate-600 font-medium">No Nipah articles match your current filter.</p>
                </div>
            )}
        </div>
    );
}
