export interface RegionConfig {
    slug: string;
    name: string;
    title: string;
    description: string;
    headline: string;
    quickAnswer: string;
    matchPatterns: string[];
    helplines: Array<{ label: string; number: string; href: string }>;
    advisories: string[];
    historicalNotes: string;
}

export const REGION_CONFIGS: Record<string, RegionConfig> = {
    india: {
        slug: 'india',
        name: 'India',
        title: 'Nipah Virus in India 2026 | Live Cases, States & Official Alerts',
        description:
            'Live 2026 Nipah virus (NiV) updates across India: Telangana (Jagtial/Karimnagar), Kerala (Kozhikode), West Bengal (Barasat), ICMR-NIV bat surveillance, and state helplines.',
        headline: 'Nipah Virus Outbreak in India (2026 Live Status)',
        quickAnswer:
            'In 2026, India recorded laboratory-confirmed Nipah virus (NiV) clusters in Barasat, West Bengal (January 2026: 2 cases), Kozhikode, Kerala (June 2026: 1 case), and Jagtial, Telangana (December 2026: 2 confirmed cases, 2 confirmed deaths, plus linked cases under review in Karimnagar). Rapid contact tracing by NCDC, ICMR-NIV Pune, and state health teams monitored over 690 contacts.',
        matchPatterns: ['india', 'telangana', 'jagtial', 'karimnagar', 'kerala', 'kozhikode', 'west bengal', 'barasat'],
        helplines: [
            { label: 'Telangana State Health', number: '104 / 108', href: 'tel:104' },
            { label: 'West Bengal Crisis Line', number: '033-2333-0180', href: 'tel:03323330180' },
            { label: 'Kerala Disha Helpline', number: '1056', href: 'tel:1056' },
        ],
        advisories: [
            'ICMR-NIV Pune mobile BSL-3 units deployed for rapid RT-PCR confirmation during 2026 clusters.',
            '2026 ICMR-NIV serosurveillance identified Pteropus fruit bat exposure in Uttar Pradesh, Maharashtra, and Goa without human spillover.',
            'Avoid unboiled palm toddy, raw date palm sap, and bat-bitten orchard fruit across endemic and alert districts.',
        ],
        historicalNotes:
            'India previously documented Nipah outbreaks in Siliguri (2001: 66 cases, 45 deaths), Nadia (2007: 5 cases, 5 deaths), and Kerala (2018–2025 recurring clusters).',
    },
    telangana: {
        slug: 'telangana',
        name: 'Telangana',
        title: 'Nipah Virus in Telangana 2026 | Jagtial & Karimnagar Cases & Helplines',
        description:
            'December 2026 Telangana Nipah virus outbreak tracker: Jagtial and Karimnagar case counts, palm toddy advisory, 400+ quarantined contacts, and Telangana 104/108 helplines.',
        headline: 'Nipah Virus in Telangana (December 2026 Active Cluster)',
        quickAnswer:
            'In December 2026, Telangana reported its first-ever Nipah virus outbreak centered in Jagtial district, with 2 laboratory-confirmed cases, 2 confirmed deaths, and linked fatalities under review in neighboring Karimnagar. Around 400 contacts were placed under quarantine and active surveillance, with a National Joint Outbreak Response Team (NJORT) and mobile BSL-3 testing deployed. Authorities linked exposure to suspected bat-contaminated palm toddy.',
        matchPatterns: ['telangana', 'jagtial', 'karimnagar'],
        helplines: [
            { label: 'Telangana State Health Helpline', number: '104', href: 'tel:104' },
            { label: 'Emergency Ambulance', number: '108', href: 'tel:108' },
        ],
        advisories: [
            'Temporary local restrictions and public warnings issued against consuming raw palm toddy in Jagtial, Metpally, and Dharmapuri.',
            'Contacts under 21-day home quarantine or hospital isolation should report fever, headache, or drowsiness immediately.',
            'Healthcare workers treating suspected encephalitis patients must use strict barrier nursing and N95 respirators.',
        ],
        historicalNotes:
            'December 2026 marks Telangana’s first confirmed human Nipah spillover event, demonstrating broader geographic risk beyond Kerala and West Bengal.',
    },
    kerala: {
        slug: 'kerala',
        name: 'Kerala',
        title: 'Nipah Virus in Kerala 2026 | Kozhikode Cases, History & Disha Helpline',
        description:
            '2026 Kerala Nipah virus tracker: June 2026 Kozhikode confirmed case, 104+ traced contacts, 2018–2025 Kerala outbreak archive, and Disha 1056 helpline.',
        headline: 'Nipah Virus in Kerala (2026 Status & Containment Record)',
        quickAnswer:
            'On June 11, 2026 (WHO DON June 25, 2026), the Kerala Health Department confirmed a laboratory-diagnosed Nipah virus case in Kozhikode district. Over 104 primary and secondary contacts were isolated and monitored under Kerala DHS protocols, successfully preventing secondary transmission.',
        matchPatterns: ['kerala', 'kozhikode', 'malappuram', 'palakkad', 'wayanad'],
        helplines: [
            { label: 'Kerala Disha Helpline', number: '1056', href: 'tel:1056' },
            { label: 'Kozhikode Control Room', number: '0495-2381000', href: 'tel:04952381000' },
        ],
        advisories: [
            'Kerala DHS enforces immediate contact line-listing, route-map publication, and BSL-3/point-of-care RT-PCR verification.',
            'Wash and peel seasonal orchard fruits (rambutan, guava, mango) and avoid fallen or bat-bitten produce.',
        ],
        historicalNotes:
            'Kerala has managed sporadic spillover outbreaks since May 2018 (Kozhikode: 17 deaths), building one of South Asia’s fastest contact-tracing response systems.',
    },
    'west-bengal': {
        slug: 'west-bengal',
        name: 'West Bengal',
        title: 'Nipah Virus in West Bengal 2026 | Barasat Cluster (WHO DON593) & Helplines',
        description:
            '2026 West Bengal Nipah virus report: January 2026 Barasat, North 24 Parganas healthcare cluster (WHO DON593), Siliguri 2001 & Nadia 2007 history, and crisis numbers.',
        headline: 'Nipah Virus in West Bengal (2026 WHO DON593 & History)',
        quickAnswer:
            'In January 2026 (WHO DON593), India’s IHR Focal Point notified WHO of two laboratory-confirmed Nipah virus cases among healthcare workers in Barasat, North 24 Parganas district, West Bengal. Over 190 traced contacts tested negative following mobile BSL-3 deployment, marking West Bengal’s first recorded cases since 2007.',
        matchPatterns: ['west bengal', 'barasat', 'north 24', 'siliguri', 'nadia', 'bengal'],
        helplines: [
            { label: 'West Bengal Health Crisis Line', number: '033-2333-0180', href: 'tel:03323330180' },
            { label: 'State Emergency Contact', number: '98747-08858', href: 'tel:9874708858' },
        ],
        advisories: [
            'Strict hospital infection prevention and control (IPC) protocols remain vital after the January 2026 Barasat healthcare worker cluster.',
            'Do not consume raw date palm sap (khejur rosh) harvested overnight in open pots accessible to fruit bats.',
        ],
        historicalNotes:
            'West Bengal recorded India’s first Nipah outbreak in Siliguri (2001: 66 cases, 45 deaths) and a second cluster in Nadia (2007: 5 cases, 5 deaths).',
    },
    bangladesh: {
        slug: 'bangladesh',
        name: 'Bangladesh',
        title: 'Nipah Virus in Bangladesh 2026 | Rajshahi Case, Date Palm Sap & IEDCR',
        description:
            '2026 Bangladesh Nipah virus tracker: February 2026 Naogaon/Rajshahi Division confirmed case, winter date palm sap precautions, and IEDCR 10655 surveillance hotline.',
        headline: 'Nipah Virus in Bangladesh (2026 Seasonal Surveillance)',
        quickAnswer:
            'On February 3, 2026 (WHO DON Feb 6, 2026), Bangladesh confirmed a fatal Nipah virus case in Naogaon District, Rajshahi Division linked to raw date palm sap consumption. Thirty-five traced close contacts were monitored by IEDCR and tested negative, containing onward spread.',
        matchPatterns: ['bangladesh', 'rajshahi', 'naogaon', 'dhaka', 'faridpur', 'manikganj'],
        helplines: [
            { label: 'IEDCR Surveillance Hotline', number: '10655', href: 'tel:10655' },
            { label: 'IEDCR Direct Line', number: '+880 1944-333222', href: 'tel:+8801944333222' },
        ],
        advisories: [
            'Peak seasonal spillover risk in Bangladesh occurs during winter months (December–April) when raw date palm sap (khejur rosh) is harvested.',
            'Use bamboo skirts (bana) to cover sap collection pots and always boil sap before consumption.',
        ],
        historicalNotes:
            'Bangladesh experiences near-annual winter Nipah spillovers tracked by IEDCR and icddr,b, primarily across northwestern and central divisions.',
    },
};
