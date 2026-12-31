import { Head, router } from '@inertiajs/react';
import { useState } from 'react';
import AppLayout from '@/layouts/AppLayout';
import MediaCard from '@/components/MediaCard';
import Pagination from '@/components/Pagination';
import { AURA_OPTIONS, AuraKey, filterMediaBySearchAndAura } from '@/lib/discovery';
import { Media, Genre, PaginatedData } from '@/types';

interface Props {
    mediaList: PaginatedData<Media>;
    genres: Genre[];
    filters: {
        search?: string;
        type?: string;
        genre?: string;
    };
}

export default function Home({ mediaList, genres, filters }: Props) {
    const activeType = filters.type || 'all';
    const activeGenre = filters.genre || '';
    const [liveSearch, setLiveSearch] = useState(filters.search ?? '');
    const [activeAura, setActiveAura] = useState<AuraKey | null>(null);

    const filteredMedia = filterMediaBySearchAndAura(mediaList.data, liveSearch, activeAura);

    const handleTypeChange = (type: string) => {
        router.get('/', { ...filters, type: type === 'all' ? undefined : type }, { preserveState: true });
    };

    const handleGenreChange = (genreSlug: string) => {
        if (activeGenre === genreSlug) {
            router.get('/', { ...filters, genre: undefined }, { preserveState: true });
        } else {
            router.get('/', { ...filters, genre: genreSlug }, { preserveState: true });
        }
    };

    const handleClearFilters = () => {
        setLiveSearch('');
        setActiveAura(null);
        router.get('/');
    };

    return (
        <AppLayout>
            <Head title="Katalog Anime, Manga & Novel Terlengkap" />

            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-8">
                {/* Hero Minimalist Banner */}
                <div className="rounded-2xl border border-neutral-800 bg-gradient-to-br from-neutral-900 via-neutral-900/60 to-neutral-950 p-6 sm:p-8 mb-8">
                    <div className="max-w-2xl">
                        <span className="inline-block rounded-full bg-red-950/80 border border-red-800/60 px-3 py-1 text-xs font-semibold text-red-400 mb-3">
                            FlipPlay • Watch to Read Engine
                        </span>
                        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
                            Jelajahi Anime, Lanjutkan di Manga & Novel.
                        </h1>
                        <p className="mt-2 text-sm text-neutral-400 leading-relaxed">
                            Temukan rilisan anime favoritmu, lacak episode yang sudah ditonton, dan ketahui bab manga kelanjutannya secara presisi tanpa perlu menebak-nebak.
                        </p>
                    </div>
                </div>

                {/* Filters Row: Type Tabs */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-neutral-800 pb-4">
                    {/* Media Type Tabs */}
                    <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                        {[
                            { key: 'all', label: 'Semua Media' },
                            { key: 'anime', label: 'Anime' },
                            { key: 'manga', label: 'Manga' },
                            { key: 'lightnovel', label: 'Light Novel' },
                        ].map((tab) => (
                            <button
                                key={tab.key}
                                onClick={() => handleTypeChange(tab.key)}
                                className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                                    activeType === tab.key
                                        ? 'bg-red-600 text-white'
                                        : 'bg-neutral-900 text-neutral-400 hover:bg-neutral-800 hover:text-white'
                                }`}
                            >
                                {tab.label}
                            </button>
                        ))}
                    </div>

                    {/* Results count & Clear filters indicator */}
                    <div className="flex items-center gap-3 text-xs text-neutral-400">
                        <span>Menampilkan <b>{filteredMedia.length}</b> judul</span>
                        {(liveSearch || activeAura || filters.search || filters.genre || (filters.type && filters.type !== 'all')) && (
                            <button
                                onClick={handleClearFilters}
                                className="text-red-400 hover:underline hover:text-red-300 font-medium"
                            >
                                Reset Filter ✕
                            </button>
                        )}
                    </div>
                </div>

                {/* Unified Search & Aura-Based Discovery */}
                <div className="mt-4 flex flex-col gap-3 rounded-xl border border-neutral-800 bg-neutral-900/50 p-3.5 sm:flex-row sm:items-center sm:justify-between">
                    <div className="relative w-full sm:w-72">
                        <input
                            type="text"
                            value={liveSearch}
                            onChange={(e) => setLiveSearch(e.target.value)}
                            placeholder="Unified Search: ketik judul media..."
                            className="w-full rounded-lg border border-neutral-800 bg-neutral-950 px-3 py-1.5 text-xs text-neutral-100 placeholder-neutral-500 focus:border-red-500 focus:outline-none"
                        />
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-xs text-neutral-500 mr-1">Aura:</span>
                        {AURA_OPTIONS.map((aura) => (
                            <button
                                key={aura.key}
                                type="button"
                                title={aura.description}
                                onClick={() => setActiveAura((prev) => (prev === aura.key ? null : aura.key))}
                                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                                    activeAura === aura.key
                                        ? 'bg-red-600 text-white'
                                        : 'border border-neutral-800 bg-neutral-950 text-neutral-300 hover:border-neutral-700 hover:text-white'
                                }`}
                            >
                                {aura.label}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Genre Tag Pills */}
                <div className="mt-4 flex flex-wrap items-center gap-1.5 py-1">
                    <span className="text-xs text-neutral-500 mr-1">Genre:</span>
                    {genres.slice(0, 14).map((genre) => (
                        <button
                            key={genre.id}
                            onClick={() => handleGenreChange(genre.slug)}
                            className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                                activeGenre === genre.slug
                                    ? 'bg-neutral-200 text-neutral-900 font-semibold'
                                    : 'bg-neutral-900/80 text-neutral-400 border border-neutral-800 hover:border-neutral-700 hover:text-white'
                            }`}
                        >
                            {genre.name}
                        </button>
                    ))}
                </div>

                {/* Active search banner if search query exists */}
                {filters.search && (
                    <div className="mt-4 rounded-lg bg-neutral-900/80 border border-neutral-800 px-4 py-2.5 text-xs text-neutral-300 flex items-center justify-between">
                        <span>Hasil pencarian untuk kata kunci: <b className="text-white">"{filters.search}"</b></span>
                        <button onClick={() => router.get('/', { ...filters, search: undefined })} className="text-neutral-400 hover:text-white">✕ Hapus</button>
                    </div>
                )}

                {/* Media Cards Grid */}
                {filteredMedia.length > 0 ? (
                    <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
                        {filteredMedia.map((item) => (
                            <MediaCard key={item.id} media={item} />
                        ))}
                    </div>
                ) : (
                    <div className="mt-12 rounded-xl border border-neutral-800 bg-neutral-900/30 p-12 text-center">
                        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-neutral-900 text-neutral-500 mb-3 text-xl">
                            🔍
                        </div>
                        <h3 className="text-base font-semibold text-white">Tidak ada media yang cocok</h3>
                        <p className="mt-1 text-xs text-neutral-400 max-w-sm mx-auto">
                            Coba ubah kata kunci pencarian atau reset filter genre untuk menemukan judul lainnya.
                        </p>
                        <button
                            onClick={handleClearFilters}
                            className="mt-4 rounded-lg bg-neutral-800 px-4 py-2 text-xs font-semibold text-white hover:bg-neutral-700 transition-colors"
                        >
                            Tampilkan Semua Judul
                        </button>
                    </div>
                )}

                {/* Pagination */}
                <div className="mt-10">
                    <Pagination links={mediaList.links} />
                </div>
            </div>
        </AppLayout>
    );
}
