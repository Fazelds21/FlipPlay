export type AuraKey = 'high-energy' | 'melancholy' | 'binge-mode' | 'mind-bender';

export interface AuraOption {
    key: AuraKey;
    label: string;
    description: string;
}

export const AURA_OPTIONS: AuraOption[] = [
    {
        key: 'high-energy',
        label: 'High Energy',
        description: 'Aksi, petualangan, olahraga, & sci-fi penuh adrenalin',
    },
    {
        key: 'melancholy',
        label: 'Melancholy',
        description: 'Drama emosional, romansa, & slice of life',
    },
    {
        key: 'binge-mode',
        label: 'Binge Mode',
        description: 'Serial tamat atau berdurasi panjang siap maraton',
    },
    {
        key: 'mind-bender',
        label: 'Mind Bender',
        description: 'Misteri, thriller, psikologis, & supranatural',
    },
];

export interface DiscoveryMedia {
    title: string;
    original_title?: string | null;
    type?: string;
    status?: string;
    episodes?: number | null;
    chapters?: number | null;
    rating_score?: number | null;
    genres?: Array<{ name?: string; slug?: string }>;
}

const HIGH_ENERGY_GENRES = new Set(['action', 'adventure', 'sports', 'mecha', 'sci-fi', 'fantasy']);
const MELANCHOLY_GENRES = new Set(['drama', 'romance', 'slice-of-life', 'psychological', 'music', 'tragedy']);
const MIND_BENDER_GENRES = new Set(['mystery', 'thriller', 'supernatural', 'horror', 'psychological', 'sci-fi']);

function extractGenreSlugs(item: DiscoveryMedia): string[] {
    return (item.genres ?? []).map((g) => (g.slug || g.name || '').toLowerCase().replace(/\s+/g, '-'));
}

export function matchesAura(item: DiscoveryMedia, aura: AuraKey): boolean {
    const slugs = extractGenreSlugs(item);

    switch (aura) {
        case 'high-energy':
            return slugs.some((s) => HIGH_ENERGY_GENRES.has(s)) || (slugs.length === 0 && (item.rating_score ?? 0) >= 8.5);
        case 'melancholy':
            return slugs.some((s) => MELANCHOLY_GENRES.has(s));
        case 'binge-mode':
            return (
                item.status === 'completed' ||
                (item.episodes ?? 0) >= 24 ||
                (item.chapters ?? 0) >= 50
            );
        case 'mind-bender':
            return slugs.some((s) => MIND_BENDER_GENRES.has(s));
    }
}

/**
 * Menyaring daftar media yang sudah diambil secara real-time berdasarkan
 * kata kunci judul (Unified Search) dan Aura yang dipilih.
 */
export function filterMediaBySearchAndAura<T extends DiscoveryMedia>(
    items: T[],
    searchQuery: string,
    activeAura: AuraKey | null,
): T[] {
    const q = searchQuery.trim().toLowerCase();

    return items.filter((item) => {
        if (q) {
            const titleMatch = item.title.toLowerCase().includes(q);
            const origMatch = (item.original_title ?? '').toLowerCase().includes(q);
            if (!titleMatch && !origMatch) return false;
        }

        if (activeAura && !matchesAura(item, activeAura)) {
            return false;
        }

        return true;
    });
}
