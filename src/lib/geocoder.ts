export interface GeoCoords {
    lat: number;
    lng: number;
    country?: string;
}

const KNOWN_LOCATIONS: Array<{ match: string; lat: number; lng: number; country: string }> = [
    { match: 'jagtial', lat: 18.7895, lng: 78.912, country: 'India' },
    { match: 'karimnagar', lat: 18.4386, lng: 79.1288, country: 'India' },
    { match: 'telangana', lat: 18.1124, lng: 79.0193, country: 'India' },
    { match: 'barasat', lat: 22.7228, lng: 88.4805, country: 'India' },
    { match: 'north 24', lat: 22.6168, lng: 88.4029, country: 'India' },
    { match: 'west bengal', lat: 22.9868, lng: 87.855, country: 'India' },
    { match: 'siliguri', lat: 26.7271, lng: 88.3953, country: 'India' },
    { match: 'nadia', lat: 23.471, lng: 88.5565, country: 'India' },
    { match: 'kozhikode', lat: 11.2588, lng: 75.7804, country: 'India' },
    { match: 'malappuram', lat: 11.051, lng: 76.0711, country: 'India' },
    { match: 'palakkad', lat: 10.7867, lng: 76.6548, country: 'India' },
    { match: 'wayanad', lat: 11.6854, lng: 76.132, country: 'India' },
    { match: 'ernakulam', lat: 9.9816, lng: 76.2999, country: 'India' },
    { match: 'kerala', lat: 10.8505, lng: 76.2711, country: 'India' },
    { match: 'rajshahi', lat: 24.3745, lng: 88.6042, country: 'Bangladesh' },
    { match: 'dhaka', lat: 23.8103, lng: 90.4125, country: 'Bangladesh' },
    { match: 'faridpur', lat: 23.607, lng: 89.8429, country: 'Bangladesh' },
    { match: 'naogaon', lat: 24.7936, lng: 88.9318, country: 'Bangladesh' },
    { match: 'bangladesh', lat: 23.685, lng: 90.3563, country: 'Bangladesh' },
    { match: 'singapore', lat: 1.3521, lng: 103.8198, country: 'Singapore' },
    { match: 'malaysia', lat: 4.2105, lng: 101.9758, country: 'Malaysia' },
    { match: 'philippines', lat: 12.8797, lng: 121.774, country: 'Philippines' },
    { match: 'india', lat: 20.5937, lng: 78.9629, country: 'India' },
];

/**
 * Resolve coordinates locally from known South/Southeast Asian outbreak hotspots.
 */
export function resolveKnownLocation(location: string): GeoCoords | null {
    if (!location) return null;
    const lower = location.toLowerCase();
    for (const entry of KNOWN_LOCATIONS) {
        if (lower.includes(entry.match)) {
            return { lat: entry.lat, lng: entry.lng, country: entry.country };
        }
    }
    return null;
}

/**
 * Resolve coordinates using local dictionary first, falling back to OpenStreetMap Nominatim.
 */
export async function geocodeLocation(location: string): Promise<GeoCoords | null> {
    const local = resolveKnownLocation(location);
    if (local) return local;
    if (!location) return null;

    try {
        const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(location)}`;
        const res = await fetch(url, {
            headers: {
                'User-Agent': 'NiV-Tracker/1.0 (https://nipahtracker.online)',
            },
        });
        if (!res.ok) return null;
        const data = (await res.json()) as Array<{ lat: string; lon: string; display_name?: string }>;
        if (!data || data.length === 0) return null;

        const lat = parseFloat(data[0].lat);
        const lng = parseFloat(data[0].lon);
        if (Number.isNaN(lat) || Number.isNaN(lng)) return null;

        const parts = (data[0].display_name || '').split(',').map(s => s.trim());
        const country = parts.length > 0 ? parts[parts.length - 1] : undefined;
        return { lat, lng, country };
    } catch {
        return null;
    }
}
