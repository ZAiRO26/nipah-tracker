import { useEffect, useState } from 'react';
import { atom } from 'nanostores';
import { useStore } from '@nanostores/react';

export type Language = 'en' | 'ml' | 'bn' | 'hi' | 'te';

export const languageStore = atom<Language>('en');

export function useLanguage(): Language {
    const lang = useStore(languageStore);
    const [hydrated, setHydrated] = useState(false);

    useEffect(() => {
        setHydrated(true);
        const saved = localStorage.getItem('niv_lang') as Language | null;
        if (saved && ['en', 'ml', 'bn', 'hi', 'te'].includes(saved) && saved !== languageStore.get()) {
            languageStore.set(saved);
        }
    }, []);

    return hydrated ? lang : 'en';
}

export const setLanguage = (lang: Language) => {
    languageStore.set(lang);
    if (typeof window !== 'undefined') {
        localStorage.setItem('niv_lang', lang);
        window.dispatchEvent(new CustomEvent('language-change', { detail: lang }));
    }
};
