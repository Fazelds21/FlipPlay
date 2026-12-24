import { Head, Link, router } from '@inertiajs/react';
import AppLayout from '@/layouts/AppLayout';
import Pagination from '@/components/Pagination';
import { UserFavorite, PaginatedData } from '@/types';

interface Props {
    favorites: PaginatedData<UserFavorite>;
    currentStatus: string;
}

export default function LibraryIndex({ favorites, currentStatus }: Props) {
    const handleStatusFilter = (status: string) => {
        router.get('/library', { status: status === 'all' ? undefined : status }, { preserveState: true });
    };

    const handleIncrementProgress = (fav: UserFavorite) => {
        router.post(`/media/${fav.media_id}/favorite`, {
            status: fav.status,
            current_progress: fav.current_progress + 1,
            is_favorite: fav.is_favorite,
        }, { preserveScroll: true });
    };

    const formatStatus = (status: string) => {
        switch (status) {
            case 'watching': return 'Sedang Menonton';
            case 'reading': return 'Sedang Membaca';
            case 'completed': return 'Selesai';
            case 'plan_to_read': return 'Rencana';
            case 'dropped': return 'Dihentikan';
            default: return status;
        }
    };

    return (
        <AppLayout>
            <Head title="Perpustakaan Saya - FlipPlay" />

            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-8">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-neutral-800 pb-5">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight text-white">
                            Perpustakaan Pribadi
                        </h1>
                        <p className="text-xs text-neutral-400 mt-1">
                            Lacak episode tontonan, progres bab bacaan manga, dan koleksi favorit kamu.
                        </p>
                    </div>

                    {/* Status Tabs */}
                    <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                        {[
                            { key: 'all', label: 'Semua' },
                            { key: 'watching', label: 'Menonton' },
                            { key: 'reading', label: 'Membaca' },
                            { key: 'completed', label: 'Selesai' },
                            { key: 'plan_to_read', label: 'Rencana' },
                            { key: 'dropped', label: 'Dropped' },
                        ].map((tab) => (
                            <button
                                key={tab.key}
                                onClick={() => handleStatusFilter(tab.key)}
                                className={`rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                                    currentStatus === tab.key
                                        ? 'bg-red-600 text-white'
                                        : 'bg-neutral-900 text-neutral-400 hover:bg-neutral-800 hover:text-white'
                                }`}
                            >
                                {tab.label}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Library Items Grid */}
                {favorites.data.length > 0 ? (
                    <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                        {favorites.data.map((fav) => (
                            <div
                                key={fav.id}
                                className="flex gap-3.5 rounded-xl border border-neutral-800 bg-neutral-900/60 p-3 hover:border-neutral-700 transition-colors"
                            >
                                {/* Thumbnail */}
                                <Link
                                    href={`/media/${fav.media?.slug}`}
                                    className="relative aspect-[3/4] w-20 shrink-0 overflow-hidden rounded-lg bg-neutral-950"
                                >
                                    <img
                                        src={fav.media?.cover_image || 'https://images.unsplash.com/photo-1519791883288-dc8bd696e667?w=300'}
                                        alt={fav.media?.title}
                                        className="h-full w-full object-cover"
                                    />
                                </Link>

                                {/* Info & Quick Controls */}
                                <div className="flex flex-1 flex-col justify-between py-0.5">
                                    <div>
                                        <div className="flex items-center justify-between gap-1 mb-1">
                                            <span className="rounded bg-neutral-800 px-1.5 py-0.5 text-[10px] font-medium text-neutral-400 capitalize">
                                                {formatStatus(fav.status)}
                                            </span>
                                            <span className="text-[11px] font-bold text-amber-400">
                                                ★ {Number(fav.media?.rating_score || 0).toFixed(1)}
                                            </span>
                                        </div>
                                        <Link
                                            href={`/media/${fav.media?.slug}`}
                                            className="font-bold text-xs text-white hover:text-red-400 line-clamp-2 transition-colors"
                                        >
                                            {fav.media?.title}
                                        </Link>
                                    </div>

                                    {/* Progress tracker */}
                                    <div className="mt-2 pt-2 border-t border-neutral-800/80 flex items-center justify-between text-xs">
                                        <span className="text-neutral-400 font-mono">
                                            {fav.media?.type === 'anime' ? 'Ep' : 'Ch'} <b>{fav.current_progress}</b>
                                            {fav.media?.episodes ? ` / ${fav.media.episodes}` : ''}
                                        </span>
                                        <button
                                            onClick={() => handleIncrementProgress(fav)}
                                            className="rounded bg-neutral-800 px-2 py-1 text-[11px] font-bold text-neutral-200 hover:bg-red-600 hover:text-white transition-colors"
                                            title="Tambah progres +1"
                                        >
                                            +1
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="mt-16 text-center py-12 rounded-xl border border-neutral-800/80 bg-neutral-900/20">
                        <p className="text-sm font-semibold text-white">Belum ada media di perpustakaan kamu</p>
                        <p className="text-xs text-neutral-400 mt-1 max-w-sm mx-auto">
                            Jelajahi katalog dan klik "Tambah ke Perpustakaan" pada anime atau manga yang sedang kamu tonton/baca.
                        </p>
                        <Link
                            href="/"
                            className="mt-4 inline-block rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-500"
                        >
                            Jelajahi Katalog Sekarang
                        </Link>
                    </div>
                )}

                {/* Pagination */}
                <div className="mt-10">
                    <Pagination links={favorites.links} />
                </div>
            </div>
        </AppLayout>
    );
}
