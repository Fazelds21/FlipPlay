import { Head, useForm } from '@inertiajs/react';
import AppLayout from '@/layouts/AppLayout';

export default function Contact() {
    const { data, setData, post, processing, errors, reset, recentlySuccessful } = useForm({
        name: '',
        email: '',
        subject: 'umum',
        message: '',
    });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        post('/contact', {
            onSuccess: () => reset(),
        });
    };

    return (
        <AppLayout>
            <Head title="Kontak & Masukan - FlipPlay" />

            <div className="mx-auto max-w-xl px-4 pt-12 sm:pt-16">
                <div className="rounded-2xl border border-neutral-800 bg-neutral-900/60 p-6 sm:p-8">
                    <div className="mb-6">
                        <span className="text-xs font-semibold text-red-400 uppercase tracking-wider">
                            Pusat Bantuan & Saran
                        </span>
                        <h1 className="text-2xl font-bold tracking-tight text-white mt-1">
                            Hubungi Tim FlipPlay
                        </h1>
                        <p className="text-xs text-neutral-400 mt-1">
                            Punya rekomendasi anime yang belum ada di katalog? Mengalami kendala teknis atau ingin berkolaborasi? Kirimkan pesanmu di sini.
                        </p>
                    </div>

                    {recentlySuccessful && (
                        <div className="mb-6 rounded-lg bg-emerald-950/80 border border-emerald-800 p-3 text-xs text-emerald-200 text-center font-medium">
                            ✓ Pesanmu berhasil dikirimkan ke tim admin!
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div>
                            <label className="block text-xs font-semibold text-neutral-300 mb-1.5">
                                Nama Lengkap
                            </label>
                            <input
                                type="text"
                                placeholder="Nama kamu"
                                value={data.name}
                                onChange={(e) => setData('name', e.target.value)}
                                className="w-full rounded-lg border border-neutral-800 bg-neutral-950 p-2.5 text-xs text-white placeholder-neutral-500 focus:border-red-500 focus:outline-none"
                                required
                            />
                            {errors.name && (
                                <p className="text-xs text-red-400 mt-1">{errors.name}</p>
                            )}
                        </div>

                        <div>
                            <label className="block text-xs font-semibold text-neutral-300 mb-1.5">
                                Alamat Email
                            </label>
                            <input
                                type="email"
                                placeholder="email@kamu.com"
                                value={data.email}
                                onChange={(e) => setData('email', e.target.value)}
                                className="w-full rounded-lg border border-neutral-800 bg-neutral-950 p-2.5 text-xs text-white placeholder-neutral-500 focus:border-red-500 focus:outline-none"
                                required
                            />
                            {errors.email && (
                                <p className="text-xs text-red-400 mt-1">{errors.email}</p>
                            )}
                        </div>

                        <div>
                            <label className="block text-xs font-semibold text-neutral-300 mb-1.5">
                                Topik / Subjek
                            </label>
                            <select
                                value={data.subject}
                                onChange={(e) => setData('subject', e.target.value)}
                                className="w-full rounded-lg border border-neutral-800 bg-neutral-950 p-2.5 text-xs text-white focus:border-red-500 focus:outline-none"
                            >
                                <option value="umum">Pertanyaan Umum</option>
                                <option value="rekomendasi">Rekomendasi Judul Anime / Manga</option>
                                <option value="kendala">Laporan Kendala / Bug</option>
                                <option value="kerjasama">Kerja Sama & Kemitraan</option>
                            </select>
                            {errors.subject && (
                                <p className="text-xs text-red-400 mt-1">{errors.subject}</p>
                            )}
                        </div>

                        <div>
                            <label className="block text-xs font-semibold text-neutral-300 mb-1.5">
                                Isi Pesan
                            </label>
                            <textarea
                                rows={4}
                                placeholder="Tuliskan pesan, masukan, atau kendalamu di sini..."
                                value={data.message}
                                onChange={(e) => setData('message', e.target.value)}
                                className="w-full rounded-lg border border-neutral-800 bg-neutral-950 p-2.5 text-xs text-white placeholder-neutral-500 focus:border-red-500 focus:outline-none"
                                required
                            />
                            {errors.message && (
                                <p className="text-xs text-red-400 mt-1">{errors.message}</p>
                            )}
                        </div>

                        <button
                            type="submit"
                            disabled={processing}
                            className="w-full rounded-lg bg-red-600 py-2.5 text-xs font-bold text-white hover:bg-red-500 transition-colors shadow-sm disabled:opacity-50"
                        >
                            {processing ? 'Mengirim...' : 'Kirim Pesan'}
                        </button>
                    </form>
                </div>
            </div>
        </AppLayout>
    );
}
