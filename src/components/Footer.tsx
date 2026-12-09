import { useLanguage } from '../stores/languageStore';
import { translations } from '../i18n/translations';

export default function Footer() {
    const language = useLanguage();
    const t = translations[language].footer || translations['en'].footer;

    return (
        <footer className="bg-white border-t border-slate-200 pt-10 pb-24 md:pb-10 mt-14">
            <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
                    <div className="col-span-1 md:col-span-2">
                        <div className="flex items-center gap-2 font-bold text-lg text-slate-900 mb-3">
                            <span className="w-2.5 h-2.5 rounded-full bg-red-600" aria-hidden="true"></span>
                            Nipah Virus Tracker 2026 (NiV-Tracker)
                        </div>
                        <p className="text-slate-600 text-sm leading-relaxed mb-4 max-w-md">
                            {t.desc}
                        </p>
                        <p className="text-xs text-slate-500">
                            Primary verification sources: WHO Disease Outbreak News, US CDC, UN ReliefWeb, ICMR-NIV, NCDC India, Kerala DHS & IEDCR Bangladesh.
                        </p>
                    </div>

                    <div>
                        <h3 className="font-bold text-slate-900 mb-3 text-sm uppercase tracking-wider">2026 Trackers &amp; Guides</h3>
                        <ul className="space-y-2 text-sm text-slate-600">
                            <li><a href="/outbreaks/india" className="hover:text-cyan-700 transition-colors">India 2026 Overview</a></li>
                            <li><a href="/outbreaks/telangana" className="hover:text-cyan-700 transition-colors">Telangana (Jagtial)</a></li>
                            <li><a href="/outbreaks/kerala" className="hover:text-cyan-700 transition-colors">Kerala (Kozhikode)</a></li>
                            <li><a href="/outbreaks/west-bengal" className="hover:text-cyan-700 transition-colors">West Bengal (Barasat)</a></li>
                            <li><a href="/outbreaks/bangladesh" className="hover:text-cyan-700 transition-colors">Bangladesh (Rajshahi)</a></li>
                            <li><a href="/symptoms" className="hover:text-cyan-700 transition-colors">Symptoms &amp; Treatment</a></li>
                        </ul>
                    </div>

                    <div>
                        <h3 className="font-bold text-slate-900 mb-3 text-sm uppercase tracking-wider">{t.resources}</h3>
                        <ul className="space-y-2 text-sm text-slate-600">
                            <li><a href="https://www.who.int/emergencies/disease-outbreak-news" target="_blank" rel="noopener noreferrer" className="hover:text-cyan-700 transition-colors">WHO Outbreak News</a></li>
                            <li><a href="https://www.cdc.gov/nipah/index.html" target="_blank" rel="noopener noreferrer" className="hover:text-cyan-700 transition-colors">US CDC Nipah Hub</a></li>
                            <li><a href="/about" className="hover:text-cyan-700 transition-colors">Methodology &amp; Sources</a></li>
                            <li><a href="/privacy" className="hover:text-cyan-700 transition-colors">Privacy &amp; Data Standards</a></li>
                            <li><a href="/rss.xml" className="hover:text-cyan-700 transition-colors">Live RSS Feed</a></li>
                        </ul>
                    </div>
                </div>

                <div className="border-t border-slate-200 pt-6 flex flex-col sm:flex-row justify-between items-center gap-3 text-xs text-slate-500">
                    <p>© {new Date().getUTCFullYear()} Nipah Virus Tracker · Built by <strong className="text-slate-700 font-semibold">Krinok Technologies</strong>. {t.rights}</p>
                    <p>For medical emergencies in India call local state health control rooms or 108/104.</p>
                </div>
            </div>
        </footer>
    );
}
