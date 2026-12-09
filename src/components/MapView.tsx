import { Map as MapLibreMap, Marker, NavigationControl, Popup, setWorkerUrl } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import type { OutbreakEvent } from '../types';
import { resolveKnownLocation } from '../lib/geocoder';
import { useEffect, useMemo, useRef, useState } from 'react';

interface MapViewProps {
    initialEvents?: OutbreakEvent[];
    compact?: boolean;
}

const HISTORICAL_CLUSTERS = [
    { id: 'hist-1998', location: 'Sungai Nipah, Malaysia', year: '1998–1999', lat: 2.6667, lng: 101.7833, cases: 265, deaths: 105, note: 'First identified NiV outbreak (pig-to-human spillover).' },
    { id: 'hist-2001', location: 'Siliguri, West Bengal', year: '2001', lat: 26.7271, lng: 88.3953, cases: 66, deaths: 45, note: 'Hospital-amplified cluster.' },
    { id: 'hist-2007', location: 'Nadia, West Bengal', year: '2007', lat: 23.471, lng: 88.5565, cases: 5, deaths: 5, note: 'Raw date palm sap spillover.' },
    { id: 'hist-2018', location: 'Kozhikode & Malappuram, Kerala', year: '2018–2025', lat: 11.15, lng: 75.92, cases: 30, deaths: 24, note: 'Recurring Kerala spillover & containment zones.' },
];

const BAT_SURVEILLANCE_ZONES = [
    { id: 'bat-up', location: 'Uttar Pradesh (ICMR-NIV 2026 Bat Study)', lat: 26.8467, lng: 80.9462, note: 'Pteropus fruit bat viral RNA / antibodies detected (no human cases).' },
    { id: 'bat-mh', location: 'Maharashtra (ICMR-NIV 2026 Bat Study)', lat: 19.076, lng: 72.8777, note: 'Pteropus fruit bat serosurvey positive (no human cases).' },
    { id: 'bat-ga', location: 'Goa (ICMR-NIV 2026 Bat Study)', lat: 15.2993, lng: 74.124, note: 'Pteropus fruit bat serosurvey positive (no human cases).' },
];

export default function MapView({ initialEvents, compact = false }: MapViewProps) {
    const [events, setEvents] = useState<OutbreakEvent[]>(initialEvents || []);
    const [loading, setLoading] = useState(!initialEvents);
    const [projectionMode, setProjectionMode] = useState<'globe' | 'mercator'>('globe');
    const [showConfirmed, setShowConfirmed] = useState(true);
    const [showSuspected, setShowSuspected] = useState(true);
    const [showHistorical, setShowHistorical] = useState(false);
    const [showBatReservoir, setShowBatReservoir] = useState(false);
    const [quarterFilter, setQuarterFilter] = useState<'ALL' | 'Q1' | 'Q2' | 'Q4'>('ALL');
    const [selectedEvent, setSelectedEvent] = useState<OutbreakEvent | null>(null);
    const [mapError, setMapError] = useState<string | null>(null);

    const containerRef = useRef<HTMLDivElement | null>(null);
    const mapRef = useRef<MapLibreMap | null>(null);
    const markersRef = useRef<Marker[]>([]);

    useEffect(() => {
        if (!initialEvents || initialEvents.length === 0) {
            fetch('/api/stats')
                .then((res) => res.json())
                .then((data) => {
                    if (Array.isArray(data)) setEvents(data);
                })
                .catch((err) => console.error(err))
                .finally(() => setLoading(false));
        }

        const onRefresh = (e: Event) => {
            const detail = (e as CustomEvent).detail;
            if (Array.isArray(detail?.events)) {
                setEvents(detail.events);
            }
        };
        window.addEventListener('niv-data-updated', onRefresh);
        return () => window.removeEventListener('niv-data-updated', onRefresh);
    }, [initialEvents]);

    const mappedEvents = useMemo(() => {
        return events
            .map((ev) => {
                const fallback = ev.latitude != null && ev.longitude != null ? null : resolveKnownLocation(ev.location);
                const lat = ev.latitude ?? ev.lat ?? fallback?.lat;
                const lng = ev.longitude ?? ev.lng ?? fallback?.lng;
                return lat != null && lng != null ? { ...ev, lat, lng } : null;
            })
            .filter((ev): ev is OutbreakEvent & { lat: number; lng: number } => ev !== null)
            .filter((ev) => {
                if (ev.status === 'CONFIRMED' && !showConfirmed) return false;
                if (ev.status === 'SUSPECTED' && !showSuspected) return false;
                if (quarterFilter === 'ALL') return true;
                const month = new Date(ev.date).getUTCMonth() + 1;
                if (quarterFilter === 'Q1') return month >= 1 && month <= 3;
                if (quarterFilter === 'Q2') return month >= 4 && month <= 6;
                if (quarterFilter === 'Q4') return month >= 10 && month <= 12;
                return true;
            });
    }, [events, showConfirmed, showSuspected, quarterFilter]);

    useEffect(() => {
        if (loading || !containerRef.current || mapRef.current) return;

        try {
            setWorkerUrl('/maplibre-gl-worker.mjs');
            const map = new MapLibreMap({
                container: containerRef.current,
                center: [79.5, 19.0],
                zoom: projectionMode === 'globe' ? (compact ? 2.4 : 2.6) : (compact ? 3.5 : 3.8),
                pitch: 0,
                style: {
                    version: 8,
                    projection: { type: projectionMode },
                    sky: {
                        'sky-color': '#0f172a',
                        'horizon-color': '#1e293b',
                        'atmosphere-blend': 0.85,
                    },
                    sources: {
                        osm: {
                            type: 'raster',
                            tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
                            tileSize: 256,
                            attribution: '&copy; OpenStreetMap contributors',
                        },
                    },
                    layers: [
                        {
                            id: 'osm-base',
                            type: 'raster',
                            source: 'osm',
                            minzoom: 0,
                            maxzoom: 19,
                        },
                    ],
                },
            });

            map.addControl(new NavigationControl({ visualizePitch: true }), 'top-right');
            map.on('style.load', () => {
                try {
                    map.setProjection({ type: projectionMode });
                } catch {
                    // Fallback gracefully to default projection
                }
            });
            map.on('error', (e: any) => {
                if (e?.error?.message?.toLowerCase().includes('webgl')) {
                    setMapError('3D WebGL map unavailable in this browser; showing verified cluster directory.');
                }
            });

            mapRef.current = map;
        } catch {
            setMapError('Interactive map could not initialize in this browser; showing verified cluster directory.');
        }

        return () => {
            markersRef.current.forEach((m) => m.remove());
            markersRef.current = [];
            if (mapRef.current) {
                mapRef.current.remove();
                mapRef.current = null;
            }
        };
    }, [loading]);

    useEffect(() => {
        const map = mapRef.current;
        if (!map) return;
        try {
            map.setProjection({ type: projectionMode });
            if (projectionMode === 'globe') {
                map.easeTo({ zoom: compact ? 2.4 : 2.6, pitch: 0, duration: 500 });
            } else {
                map.easeTo({ zoom: compact ? 3.6 : 4.0, pitch: 0, duration: 500 });
            }
        } catch {
            // Ignore if style still loading
        }
    }, [projectionMode]);

    useEffect(() => {
        const map = mapRef.current;
        if (!map) return;

        markersRef.current.forEach((m) => m.remove());
        markersRef.current = [];

        const makeEl = (color: string, size: number, label: string, pulse: boolean) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.setAttribute('aria-label', label);
            btn.style.width = `${size}px`;
            btn.style.height = `${size}px`;
            btn.style.borderRadius = '9999px';
            btn.style.background = color;
            btn.style.border = '2.5px solid #ffffff';
            btn.style.boxShadow = pulse
                ? `0 0 0 6px ${color}33, 0 4px 10px rgba(15,23,42,0.35)`
                : '0 2px 6px rgba(15,23,42,0.3)';
            btn.style.cursor = 'pointer';
            return btn;
        };

        mappedEvents.forEach((ev) => {
            const isConfirmed = ev.status === 'CONFIRMED';
            const color = isConfirmed ? '#dc2626' : '#d97706';
            const size = Math.min(28, Math.max(16, 14 + (ev.cases || 1) * 3));
            const el = makeEl(color, size, `${ev.location}: ${ev.cases} ${ev.status}`, true);

            el.addEventListener('click', (e) => {
                e.stopPropagation();
                setSelectedEvent(ev);
                map.flyTo({ center: [ev.lng, ev.lat], zoom: 6.2, duration: 800 });
            });

            const popup = new Popup({ offset: 18 }).setHTML(
                `<div style="font-family:Figtree,sans-serif;max-width:220px;font-size:12px;color:#0f172a">
                    <div style="font-weight:700;margin-bottom:4px">${ev.location}</div>
                    <div style="margin-bottom:4px"><strong>${ev.status}</strong> · Cases: ${ev.cases} · Deaths: ${ev.deaths}</div>
                    <div style="color:#475569">${ev.transmission_route || 'Under investigation'}</div>
                </div>`
            );

            const marker = new Marker({ element: el })
                .setLngLat([ev.lng, ev.lat])
                .setPopup(popup)
                .addTo(map);
            markersRef.current.push(marker);
        });

        if (showHistorical) {
            HISTORICAL_CLUSTERS.forEach((h) => {
                const el = makeEl('#475569', 15, `Historical: ${h.location} (${h.year})`, false);
                const popup = new Popup({ offset: 14 }).setHTML(
                    `<div style="font-family:Figtree,sans-serif;max-width:210px;font-size:12px;color:#0f172a">
                        <strong>${h.location} (${h.year})</strong>
                        <div>${h.cases} cases · ${h.deaths} deaths</div>
                        <div style="color:#475569;margin-top:2px">${h.note}</div>
                    </div>`
                );
                markersRef.current.push(
                    new Marker({ element: el }).setLngLat([h.lng, h.lat]).setPopup(popup).addTo(map)
                );
            });
        }

        if (showBatReservoir) {
            BAT_SURVEILLANCE_ZONES.forEach((b) => {
                const el = makeEl('#0891b2', 16, b.location, false);
                const popup = new Popup({ offset: 14 }).setHTML(
                    `<div style="font-family:Figtree,sans-serif;max-width:210px;font-size:12px;color:#0f172a">
                        <strong style="color:#0e7490">${b.location}</strong>
                        <div style="color:#475569;margin-top:2px">${b.note}</div>
                    </div>`
                );
                markersRef.current.push(
                    new Marker({ element: el }).setLngLat([b.lng, b.lat]).setPopup(popup).addTo(map)
                );
            });
        }
    }, [mappedEvents, showHistorical, showBatReservoir]);

    const focusIndia = () => {
        mapRef.current?.flyTo({ center: [79.5, 19.5], zoom: 4.2, pitch: projectionMode === 'globe' ? 18 : 0, duration: 900 });
    };

    const focusGlobal = () => {
        mapRef.current?.flyTo({ center: [82.0, 16.0], zoom: 2.0, pitch: projectionMode === 'globe' ? 20 : 0, duration: 900 });
    };

    if (loading) {
        return <div className="h-[440px] w-full rounded-xl bg-slate-100 animate-pulse flex items-center justify-center text-slate-500">Loading 3D Outbreak Map...</div>;
    }

    const heightClass = compact ? 'h-[430px]' : 'h-[540px]';

    return (
        <div className="space-y-4">
            <div className="bg-white p-3.5 sm:p-4 rounded-xl border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Map Projection and Quick Zoom">
                    <button
                        type="button"
                        onClick={() => setProjectionMode('globe')}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors min-h-[38px] cursor-pointer ${
                            projectionMode === 'globe' ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                        }`}
                    >
                        3D Globe
                    </button>
                    <button
                        type="button"
                        onClick={() => setProjectionMode('mercator')}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors min-h-[38px] cursor-pointer ${
                            projectionMode === 'mercator' ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                        }`}
                    >
                        2D Map
                    </button>
                    <span className="h-5 w-px bg-slate-200 mx-0.5 hidden sm:inline-block" aria-hidden="true"></span>
                    <button
                        type="button"
                        onClick={focusIndia}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-cyan-50 text-cyan-900 border border-cyan-200 hover:bg-cyan-100 min-h-[38px] cursor-pointer"
                    >
                        Focus India
                    </button>
                    <button
                        type="button"
                        onClick={focusGlobal}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 text-slate-800 border border-slate-200 hover:bg-slate-200 min-h-[38px] cursor-pointer"
                    >
                        Global View
                    </button>
                </div>

                <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Map Layers">
                    <button
                        type="button"
                        onClick={() => setShowConfirmed((v) => !v)}
                        className={`px-2.5 py-1.5 rounded-lg text-xs font-bold border transition-colors min-h-[36px] cursor-pointer ${
                            showConfirmed ? 'bg-red-600 text-white border-red-600' : 'bg-white text-slate-700 border-slate-300'
                        }`}
                    >
                        Confirmed
                    </button>
                    <button
                        type="button"
                        onClick={() => setShowSuspected((v) => !v)}
                        className={`px-2.5 py-1.5 rounded-lg text-xs font-bold border transition-colors min-h-[36px] cursor-pointer ${
                            showSuspected ? 'bg-amber-600 text-white border-amber-600' : 'bg-white text-slate-700 border-slate-300'
                        }`}
                    >
                        Suspected
                    </button>
                    <button
                        type="button"
                        onClick={() => setShowHistorical((v) => !v)}
                        className={`px-2.5 py-1.5 rounded-lg text-xs font-bold border transition-colors min-h-[36px] cursor-pointer ${
                            showHistorical ? 'bg-slate-700 text-white border-slate-700' : 'bg-white text-slate-700 border-slate-300'
                        }`}
                    >
                        1998–2025
                    </button>
                    <button
                        type="button"
                        onClick={() => setShowBatReservoir((v) => !v)}
                        className={`px-2.5 py-1.5 rounded-lg text-xs font-bold border transition-colors min-h-[36px] cursor-pointer ${
                            showBatReservoir ? 'bg-cyan-700 text-white border-cyan-700' : 'bg-white text-slate-700 border-slate-300'
                        }`}
                    >
                        Bat Zones
                    </button>
                </div>

                <div className="flex items-center gap-1" role="group" aria-label="2026 Timeline Filter">
                    {(
                        [
                            ['ALL', 'All 2026'],
                            ['Q1', 'Jan–Feb'],
                            ['Q2', 'Jun'],
                            ['Q4', 'Dec Active'],
                        ] as const
                    ).map(([key, label]) => (
                        <button
                            key={key}
                            type="button"
                            onClick={() => setQuarterFilter(key)}
                            className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors min-h-[36px] cursor-pointer ${
                                quarterFilter === key ? 'bg-cyan-700 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                            }`}
                        >
                            {label}
                        </button>
                    ))}
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <div className={`lg:col-span-2 ${heightClass} w-full rounded-xl overflow-hidden border border-slate-200 shadow-sm relative bg-slate-900`}>
                    {mapError ? (
                        <div className="h-full w-full flex flex-col items-center justify-center p-6 text-center bg-slate-50 text-slate-700">
                            <p className="font-bold text-slate-900 mb-1">Interactive Map Fallback</p>
                            <p className="text-xs text-slate-600 max-w-md">{mapError}</p>
                        </div>
                    ) : (
                        <div ref={containerRef} className="w-full h-full" />
                    )}
                </div>

                <aside className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 flex flex-col justify-between">
                    <div>
                        <h3 className="text-base font-bold text-slate-900 mb-3">
                            {selectedEvent ? 'Selected Cluster Brief' : 'Active & Recent 2026 Areas'}
                        </h3>
                        {selectedEvent ? (
                            <div className="space-y-3 text-sm">
                                <div>
                                    <span
                                        className={`inline-block text-xs font-bold px-2 py-0.5 rounded text-white mb-2 ${
                                            selectedEvent.status === 'CONFIRMED' ? 'bg-red-600' : 'bg-amber-600'
                                        }`}
                                    >
                                        {selectedEvent.status}
                                    </span>
                                    <h4 className="text-lg font-bold text-slate-900">{selectedEvent.location}</h4>
                                    <p className="text-xs text-slate-500">
                                        {new Date(selectedEvent.date).toLocaleDateString('en-GB', {
                                            timeZone: 'UTC',
                                            day: '2-digit',
                                            month: 'short',
                                            year: 'numeric',
                                        })}
                                    </p>
                                </div>
                                <div className="grid grid-cols-3 gap-2 text-center bg-slate-50 p-3 rounded-lg border border-slate-200">
                                    <div>
                                        <span className="block text-xs text-slate-500">Cases</span>
                                        <strong className="text-base text-slate-900">{selectedEvent.cases}</strong>
                                    </div>
                                    <div>
                                        <span className="block text-xs text-slate-500">Deaths</span>
                                        <strong className="text-base text-slate-900">{selectedEvent.deaths}</strong>
                                    </div>
                                    <div>
                                        <span className="block text-xs text-slate-500">Contacts</span>
                                        <strong className="text-base text-cyan-800">{selectedEvent.contacts_traced || 0}</strong>
                                    </div>
                                </div>
                                {selectedEvent.transmission_route && (
                                    <p className="text-xs text-slate-700">
                                        <strong>Suspected Vector:</strong> {selectedEvent.transmission_route}
                                    </p>
                                )}
                                <p className="text-xs text-slate-600 leading-relaxed">{selectedEvent.raw_snippet}</p>
                                <div className="flex items-center justify-between pt-2">
                                    <a
                                        href={selectedEvent.source_url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="text-xs font-bold text-cyan-700 hover:underline"
                                    >
                                        {selectedEvent.source_name || 'Primary Source'} &rarr;
                                    </a>
                                    <button
                                        type="button"
                                        onClick={() => setSelectedEvent(null)}
                                        className="text-xs font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
                                    >
                                        Show All
                                    </button>
                                </div>
                            </div>
                        ) : (
                            <ul className="space-y-2.5 text-sm">
                                {mappedEvents.map((ev) => (
                                    <li key={ev.id}>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setSelectedEvent(ev);
                                                mapRef.current?.flyTo({ center: [ev.lng, ev.lat], zoom: 6.2, duration: 800 });
                                            }}
                                            className="w-full text-left p-3 rounded-lg border border-slate-200 hover:border-cyan-400 hover:bg-cyan-50/40 transition-colors cursor-pointer"
                                        >
                                            <div className="flex items-center justify-between gap-2">
                                                <span className="font-bold text-slate-900">{ev.location}</span>
                                                <span
                                                    className={`text-[11px] font-bold px-2 py-0.5 rounded ${
                                                        ev.status === 'CONFIRMED'
                                                            ? 'bg-red-100 text-red-900'
                                                            : 'bg-amber-100 text-amber-900'
                                                    }`}
                                                >
                                                    {ev.cases} {ev.status}
                                                </span>
                                            </div>
                                            <p className="text-xs text-slate-500 mt-1">
                                                {ev.deaths} {ev.deaths === 1 ? 'death' : 'deaths'} · {ev.contacts_traced || 0} contacts traced
                                            </p>
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>
                    <p className="text-[11px] text-slate-500 pt-4 border-t border-slate-200 mt-4">
                        Verified against WHO, MoHFW/NCDC, Kerala DHS &amp; IEDCR. Rotate 3D globe or click any area to zoom in.
                    </p>
                </aside>
            </div>
        </div>
    );
}
