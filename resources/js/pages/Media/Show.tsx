import { useState } from 'react';
import { Head, Link, useForm, usePage, router } from '@inertiajs/react';
import AppLayout from '@/layouts/AppLayout';
import { Media, UserFavorite, SharedProps } from '@/types';

interface Props {
    media: Media;
    userFavorite: UserFavorite | null;
}

export default function Show({ media, userFavorite }: Props) {
    const { auth } = usePage<SharedProps>().props;

    // Library form status & progress
    const favoriteForm = useForm({
        status: userFavorite?.status || (media.type === 'manga' || media.type === 'lightnovel' ? 'reading' : 'watching'),
        current_progress: userFavorite?.current_progress || 0,
        is_favorite: userFavorite?.is_favorite ?? true,
    });

    const handleSaveLibrary = (e: React.FormEvent) => {
        e.preventDefault();
        favoriteForm.post(`/media/${media.id}/favorite`, {
            preserveScroll: true,
        });
    };

    const handleDeleteLibrary = () => {
        if (confirm('Hapus judul ini dari perpustakaan kamu?')) {
            router.delete(`/media/${media.id}/favorite`, {
                preserveScroll: true,
            });
        }
    };

    // Review form
    const reviewForm = useForm({
        rating: 5,
        comment: '',
    });

    const handleReviewSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        reviewForm.post(`/media/${media.id}/reviews`, {
            preserveScroll: true,
            onSuccess: () => reviewForm.reset('comment'),
        });
    };

    const handleDeleteReview = (reviewId: number) => {
        if (confirm('Hapus ulasan kamu?')) {
            router.delete(`/reviews/${reviewId}`, {
                preserveScroll: true,
            });
        }
    };

    const maxProgress = media.episodes || media.chapters || 999;

    return (
        <AppLayout>
            <Head title={`${media.title} - FlipPlay`} />

            {/* Back Navigation Bar */}
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-6">
                <Link
                    href="/"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-neutral-400 hover:text-white transition-colors"
                >
                    <span>←</span>
                    <span>Kembali ke Katalog</span>
                </Link>
            </div>

            {/* Main Content Layout */}
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-4">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                    {/* Left Column: Poster & Library Action Box (4 cols) */}
                    <div className="lg:col-span-4 flex flex-col gap-6">
                        {/* High-res Poster */}
                        <div className="relative aspect-[3/4] w-full overflow-hidden rounded-2xl border border-neutral-800 bg-neutral-900 shadow-xl shadow-black/60">
                            <img
                                src={media.cover_image || 'https://images.unsplash.com/photo-1519791883288-dc8bd696e667?w=600'}
                                alt={media.title}
                                className="h-full w-full object-cover"
                            />
                            <div className="absolute right-3 top-3 flex items-center gap-1 rounded-md bg-neutral-950/90 px-2.5 py-1 text-sm font-bold text-amber-400 backdrop-blur-sm border border-neutral-800">
                                <span>★</span>
                                <span>{Number(media.rating_score).toFixed(1)}</span>
                            </div>
                        </div>

                        {/* Library Tracker Card */}
                        <div className="rounded-xl border border-neutral-800 bg-neutral-900/70 p-5">
                            <h3 className="text-sm font-bold text-white mb-3 flex items-center justify-between">
                                <span>Status Perpustakaan</span>
                                {userFavorite && (
                                    <span className="text-[11px] font-semibold text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-800/60">
                                        Tersimpan di Akun
                                    </span>
                                )}
                            </h3>

                            {auth.user ? (
                                <form onSubmit={handleSaveLibrary} className="space-y-4">
                                    <div>
                                        <label className="block text-xs font-medium text-neutral-400 mb-1.5">
                                            Status Progres
                                        </label>
                                        <select
                                            value={favoriteForm.data.status}
                                            onChange={(e) => favoriteForm.setData('status', e.target.value as any)}
                                            className="w-full rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-xs text-white focus:border-red-500 focus:outline-none"
                                        >
                                            <option value="watching">Sedang Menonton (Watching)</option>
                                            <option value="reading">Sedang Membaca (Reading)</option>
                                            <option value="completed">Selesai (Completed)</option>
                                            <option value="plan_to_read">Rencana Nonton/Baca (Plan)</option>
                                            <option value="dropped">Dihentikan (Dropped)</option>
                                        </select>
                                    </div>

                                    <div>
                                        <label className="block text-xs font-medium text-neutral-400 mb-1.5">
                                            Progres ({media.type === 'anime' ? 'Episode' : 'Chapter'}):
                                        </label>
                                        <div className="flex items-center gap-2">
                                            <button
                                                type="button"
                                                onClick={() => favoriteForm.setData('current_progress', Math.max(0, favoriteForm.data.current_progress - 1))}
                                                className="h-8 w-8 rounded bg-neutral-800 text-neutral-300 font-bold hover:bg-neutral-700"
                                            >
                                                -
                                            </button>
                                            <input
                                                type="number"
                                                min={0}
                                                max={maxProgress}
                                                value={favoriteForm.data.current_progress}
                                                onChange={(e) => favoriteForm.setData('current_progress', parseInt(e.target.value) || 0)}
                                                className="w-full rounded border border-neutral-700 bg-neutral-950 px-3 py-1.5 text-center text-xs text-white font-mono"
                                            />
                                            <button
                                                type="button"
                                                onClick={() => favoriteForm.setData('current_progress', Math.min(maxProgress, favoriteForm.data.current_progress + 1))}
                                                className="h-8 w-8 rounded bg-neutral-800 text-neutral-300 font-bold hover:bg-neutral-700"
                                            >
                                                +
                                            </button>
                                            {media.episodes && (
                                                <span className="text-xs text-neutral-500 whitespace-nowrap">
                                                    / {media.episodes}
                                                </span>
                                            )}
                                        </div>
                                    </div>

                                    <div className="pt-2 flex items-center gap-2">
                                        <button
                                            type="submit"
                                            disabled={favoriteForm.processing}
                                            className="flex-1 rounded-lg bg-red-600 py-2 text-xs font-bold text-white hover:bg-red-500 transition-colors disabled:opacity-50"
                                        >
                                            {userFavorite ? 'Perbarui Progres' : '+ Tambah ke Perpustakaan'}
                                        </button>
                                        {userFavorite && (
                                            <button
                                                type="button"
                                                onClick={handleDeleteLibrary}
                                                className="rounded-lg border border-neutral-700 p-2 text-xs text-neutral-400 hover:text-red-400 hover:border-red-900 transition-colors"
                                                title="Hapus dari library"
                                            >
                                                🗑
                                            </button>
                                        )}
                                    </div>
                                </form>
                            ) : (
                                <div className="text-center py-3">
                                    <p className="text-xs text-neutral-400 mb-3">
                                        Masuk untuk melacak progres tontonan dan bab bacaan kamu.
                                    </p>
                                    <Link
                                        href="/login"
                                        className="inline-block w-full rounded-lg bg-neutral-800 py-2 text-xs font-semibold text-white hover:bg-neutral-700"
                                    >
                                        Masuk Sekarang
                                    </Link>
                                </div>
                            )}
                        </div>

                        {/* Metadata Details Table */}
                        <div className="rounded-xl border border-neutral-800 bg-neutral-900/40 p-4 text-xs text-neutral-300 space-y-2.5">
                            <div className="flex justify-between border-b border-neutral-800 pb-2">
                                <span className="text-neutral-500">Tipe Media:</span>
                                <span className="font-semibold uppercase text-neutral-200">{media.type}</span>
                            </div>
                            <div className="flex justify-between border-b border-neutral-800 pb-2">
                                <span className="text-neutral-500">Status Rilis:</span>
                                <span className="capitalize text-neutral-200">{media.status}</span>
                            </div>
                            {media.episodes && (
                                <div className="flex justify-between border-b border-neutral-800 pb-2">
                                    <span className="text-neutral-500">Total Episode:</span>
                                    <span className="text-neutral-200">{media.episodes} Episode</span>
                                </div>
                            )}
                            {media.chapters && (
                                <div className="flex justify-between border-b border-neutral-800 pb-2">
                                    <span className="text-neutral-500">Total Bab (Chapters):</span>
                                    <span className="text-neutral-200">{media.chapters} Bab</span>
                                </div>
                            )}
                            {media.release_year && (
                                <div className="flex justify-between">
                                    <span className="text-neutral-500">Tahun Rilis:</span>
                                    <span className="text-neutral-200">{media.release_year}</span>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Right Column: Titles, Synopsis, Watch-to-Read, Reviews (8 cols) */}
                    <div className="lg:col-span-8 space-y-8">
                        {/* Title and Badge Header */}
                        <div>
                            <div className="flex flex-wrap items-center gap-2 mb-2">
                                <span className="rounded bg-red-600/90 px-2 py-0.5 text-xs font-bold uppercase tracking-wider text-white">
                                    {media.type}
                                </span>
                                <span className="rounded bg-neutral-800 px-2 py-0.5 text-xs font-medium text-neutral-300">
                                    {media.status}
                                </span>
                            </div>
                            <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                                {media.title}
                            </h1>
                            {media.original_title && (
                                <p className="text-sm text-neutral-400 mt-1 italic">
                                    {media.original_title}
                                </p>
                            )}

                            {/* Genres Pills */}
                            {media.genres && media.genres.length > 0 && (
                                <div className="mt-4 flex flex-wrap gap-1.5">
                                    {media.genres.map((genre) => (
                                        <Link
                                            key={genre.id}
                                            href={`/?genre=${genre.slug}`}
                                            className="rounded-md border border-neutral-800 bg-neutral-900 px-3 py-1 text-xs text-neutral-300 hover:border-neutral-700 hover:text-white transition-colors"
                                        >
                                            {genre.name}
                                        </Link>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* Synopsis */}
                        <div className="rounded-xl border border-neutral-800 bg-neutral-900/40 p-5">
                            <h2 className="text-sm font-bold text-white mb-2">Sinopsis</h2>
                            <p className="text-sm leading-relaxed text-neutral-300 whitespace-pre-line">
                                {media.synopsis || 'Sinopsis belum tersedia untuk media ini.'}
                            </p>
                        </div>

                        {/* SPECIAL FEATURE: "Watch to Read" (Sambungan Adaptasi Cerita) */}
                        {media.relations && media.relations.length > 0 && (
                            <div className="rounded-2xl border-2 border-red-900/60 bg-gradient-to-r from-red-950/40 via-neutral-900/80 to-neutral-900/60 p-6 shadow-lg shadow-black/40">
                                <div className="flex items-center gap-2 text-red-400 font-bold text-xs uppercase tracking-wider mb-2">
                                    <span>📖</span>
                                    <span>Fitur Unggulan: Watch to Read (Sambungan Adaptasi)</span>
                                </div>

                                {media.relations.map((rel) => (
                                    <div key={rel.id} className="mt-3 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                                        <div>
                                            <h3 className="text-base font-bold text-white">
                                                {rel.note || `Lanjutkan membaca dari ${rel.continue_at_chapter || 'Chapter berikutnya'}`}
                                            </h3>
                                            <p className="text-xs text-neutral-300 mt-1">
                                                Selesai menonton anime ini? Karya aslinya terus berlanjut di{' '}
                                                <b className="text-red-400">
                                                    {rel.target_media?.title || 'karya lanjutan'}
                                                </b>.
                                            </p>
                                        </div>

                                        {rel.target_media && (
                                            <Link
                                                href={`/media/${rel.target_media.slug}`}
                                                className="rounded-lg bg-red-600 px-4 py-2 text-xs font-bold text-white hover:bg-red-500 transition-colors whitespace-nowrap shadow-sm"
                                            >
                                                Buka {rel.target_media.type === 'manga' ? 'Manga' : 'Novel'} Lanjutan →
                                            </Link>
                                        )}
                                    </div>
                                ))}
                            </div>
                        )}

                        {/* Community Reviews Section */}
                        <div className="space-y-6 pt-4 border-t border-neutral-800">
                            <div className="flex items-center justify-between">
                                <h2 className="text-lg font-bold text-white">
                                    Ulasan Komunitas ({media.reviews?.length || 0})
                                </h2>
                                <span className="text-xs text-amber-400 font-bold bg-amber-950/60 border border-amber-800/60 px-2.5 py-1 rounded-md">
                                    Rata-rata: ★ {Number(media.rating_score).toFixed(1)} / 5.0
                                </span>
                            </div>

                            {/* Add Review Form */}
                            {auth.user ? (
                                <form onSubmit={handleReviewSubmit} className="rounded-xl border border-neutral-800 bg-neutral-900/60 p-4 space-y-3">
                                    <div className="flex items-center justify-between">
                                        <span className="text-xs font-semibold text-neutral-200">
                                            Tulis Ulasan Kamu ({auth.user.username})
                                        </span>
                                        <div className="flex items-center gap-1">
                                            <span className="text-xs text-neutral-400 mr-1">Rating:</span>
                                            {[1, 2, 3, 4, 5].map((star) => (
                                                <button
                                                    key={star}
                                                    type="button"
                                                    onClick={() => reviewForm.setData('rating', star)}
                                                    className={`text-base transition-colors ${
                                                        star <= reviewForm.data.rating ? 'text-amber-400' : 'text-neutral-700'
                                                    }`}
                                                >
                                                    ★
                                                </button>
                                            ))}
                                            <span className="text-xs font-bold text-amber-400 ml-1">
                                                {reviewForm.data.rating}.0
                                            </span>
                                        </div>
                                    </div>

                                    <textarea
                                        rows={3}
                                        placeholder="Bagaimana pendapatmu tentang animasi, alur cerita, atau karakter anime ini?"
                                        value={reviewForm.data.comment}
                                        onChange={(e) => reviewForm.setData('comment', e.target.value)}
                                        className="w-full rounded-lg border border-neutral-800 bg-neutral-950 p-3 text-xs text-white placeholder-neutral-500 focus:border-red-500 focus:outline-none"
                                        required
                                    />

                                    {reviewForm.errors.comment && (
                                        <p className="text-xs text-red-400">{reviewForm.errors.comment}</p>
                                    )}

                                    <div className="flex justify-end">
                                        <button
                                            type="submit"
                                            disabled={reviewForm.processing}
                                            className="rounded-lg bg-red-600 px-4 py-1.5 text-xs font-bold text-white hover:bg-red-500 transition-colors disabled:opacity-50"
                                        >
                                            Kirim Ulasan
                                        </button>
                                    </div>
                                </form>
                            ) : (
                                <div className="rounded-xl border border-neutral-800/80 bg-neutral-900/30 p-4 text-center text-xs text-neutral-400">
                                    Ingin membagikan pendapatmu?{' '}
                                    <Link href="/login" className="text-red-400 font-semibold hover:underline">
                                        Masuk ke akunmu
                                    </Link>{' '}
                                    untuk menulis ulasan.
                                </div>
                            )}

                            {/* Reviews List */}
                            {media.reviews && media.reviews.length > 0 ? (
                                <div className="space-y-3">
                                    {media.reviews.map((rev) => (
                                        <div
                                            key={rev.id}
                                            className="rounded-xl border border-neutral-800/80 bg-neutral-900/30 p-4 text-xs space-y-2"
                                        >
                                            <div className="flex items-center justify-between">
                                                <div className="flex items-center gap-2">
                                                    <img
                                                        src={rev.user?.avatar_url || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150'}
                                                        alt={rev.user?.username || 'User'}
                                                        className="h-6 w-6 rounded-full object-cover border border-neutral-700"
                                                    />
                                                    <span className="font-semibold text-neutral-200">
                                                        {rev.user?.username || 'Pengguna'}
                                                    </span>
                                                </div>
                                                <div className="flex items-center gap-2">
                                                    <span className="font-bold text-amber-400">
                                                        ★ {Number(rev.rating).toFixed(1)}
                                                    </span>
                                                    {auth.user && auth.user.id === rev.user_id && (
                                                        <button
                                                            onClick={() => handleDeleteReview(rev.id)}
                                                            className="text-neutral-500 hover:text-red-400 transition-colors"
                                                            title="Hapus ulasan saya"
                                                        >
                                                            ✕
                                                        </button>
                                                    )}
                                                </div>
                                            </div>
                                            <p className="text-neutral-300 leading-relaxed pl-8">
                                                {rev.comment}
                                            </p>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <p className="text-xs text-neutral-500 text-center py-4">
                                    Belum ada ulasan untuk judul ini. Jadilah yang pertama memberikan ulasan!
                                </p>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}
