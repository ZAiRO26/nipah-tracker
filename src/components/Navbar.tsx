import { useLanguage } from '../stores/languageStore';
import { translations } from '../i18n/translations';
import InstallButton from './InstallButton';
import LanguageSelector from './LanguageSelector';
import NotificationButton from './NotificationButton';
import ShareButton from './ShareButton';

export default function Navbar() {
    const language = useLanguage();
    const t = translations[language].nav;

    return (
        <nav aria-label="Main Navigation" className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2">
            <a href="/" className="flex items-center gap-2.5 font-bold text-lg sm:text-xl text-slate-900 hover:opacity-85 transition-opacity min-h-[44px]">
                <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-red-50 border border-red-200 text-red-600 shrink-0" aria-hidden="true">
                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4m0 4h.01" />
                    </svg>
                </span>
                <span className="tracking-tight">NiV-Tracker</span>
            </a>

            <div className="flex items-center gap-1 sm:gap-2">
                <InstallButton />
                <div className="hidden md:flex items-center gap-1 mr-2">
                    <a href="/" className="px-3 py-2 rounded-lg text-sm font-semibold text-slate-700 hover:text-cyan-700 hover:bg-cyan-50/70 transition-colors min-h-[44px] inline-flex items-center">{t.home}</a>
                    <a href="/tracker" className="px-3 py-2 rounded-lg text-sm font-semibold text-slate-700 hover:text-cyan-700 hover:bg-cyan-50/70 transition-colors min-h-[44px] inline-flex items-center">{t.tracker}</a>
                    <a href="/news" className="px-3 py-2 rounded-lg text-sm font-semibold text-slate-700 hover:text-cyan-700 hover:bg-cyan-50/70 transition-colors min-h-[44px] inline-flex items-center">{t.news}</a>
                    <a href="/safety" className="px-3 py-2 rounded-lg text-sm font-semibold text-slate-700 hover:text-cyan-700 hover:bg-cyan-50/70 transition-colors min-h-[44px] inline-flex items-center">{t.safety}</a>
                    <a href="/about" className="px-3 py-2 rounded-lg text-sm font-semibold text-slate-700 hover:text-cyan-700 hover:bg-cyan-50/70 transition-colors min-h-[44px] inline-flex items-center">{t.about}</a>
                </div>
                <LanguageSelector />
                <NotificationButton />
                <ShareButton />
            </div>
        </nav>
    );
}
