import { useState, useEffect } from 'react';
import { useLanguage } from '../stores/languageStore';
import { requestForToken, onMessageListener } from '../lib/firebase';

export default function NotificationButton() {
    const language = useLanguage();
    const [permission, setPermission] = useState<NotificationPermission>('default');
    const [loading, setLoading] = useState(false);
    const [statusNote, setStatusNote] = useState<string | null>(null);

    useEffect(() => {
        if (typeof window !== 'undefined' && 'Notification' in window) {
            setPermission(Notification.permission);
        }
    }, []);

    useEffect(() => {
        onMessageListener()
            .then((payload: any) => {
                if (payload?.notification?.title) {
                    setStatusNote(payload.notification.title);
                }
            })
            .catch((err) => console.log('Notification listener error:', err));
    }, []);

    const handleSubscribe = async () => {
        setLoading(true);
        setStatusNote(null);
        const token = await requestForToken();

        if (token) {
            setPermission('granted');
            try {
                await fetch('/api/subscribe', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ token, region: 'Global', language }),
                });
                setStatusNote('Alerts enabled');
            } catch {
                setStatusNote('Alerts enabled locally');
            }
        } else if (typeof window !== 'undefined' && 'Notification' in window) {
            if (Notification.permission === 'denied') {
                setStatusNote('Notifications blocked in browser settings');
            }
            setPermission(Notification.permission);
        }
        setLoading(false);
    };

    if (permission === 'granted') {
        return (
            <button
                type="button"
                className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] p-2 rounded-full text-emerald-700 bg-emerald-50 hover:bg-emerald-100 transition-colors cursor-pointer"
                title={statusNote || 'Nipah Alerts Active'}
                aria-label="Nipah Alerts Active"
            >
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="currentColor" stroke="none">
                    <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path>
                    <path d="M13.73 21a2 2 0 0 1-3.46 0"></path>
                </svg>
            </button>
        );
    }

    return (
        <button
            type="button"
            onClick={handleSubscribe}
            disabled={loading}
            className={`inline-flex items-center justify-center min-h-[44px] min-w-[44px] p-2 rounded-full text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer ${loading ? 'opacity-50 cursor-wait' : ''}`}
            title={statusNote || 'Enable Outbreak Alerts'}
            aria-label="Enable Outbreak Alerts"
        >
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path>
                <path d="M13.73 21a2 2 0 0 1-3.46 0"></path>
                {permission === 'denied' && (
                    <line x1="4" y1="4" x2="20" y2="20"></line>
                )}
            </svg>
        </button>
    );
}
