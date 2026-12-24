import { Head, Link, useForm } from '@inertiajs/react';
import AppLayout from '@/layouts/AppLayout';

export default function Register() {
    const { data, setData, post, processing, errors } = useForm({
        username: '',
        email: '',
        password: '',
        password_confirmation: '',
    });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        post('/register');
    };

    return (
        <AppLayout>
            <Head title="Daftar Akun Baru - FlipPlay" />

            <div className="mx-auto max-w-md px-4 pt-12 sm:pt-16">
                <div className="rounded-2xl border border-neutral-800 bg-neutral-900/70 p-6 sm:p-8 shadow-2xl shadow-black/60">
                    <div className="text-center mb-6">
                        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-600 font-bold text-white text-xl tracking-wider mx-auto mb-3">
                            F
                        </span>
                        <h1 className="text-xl font-bold tracking-tight text-white">
                            Buat Akun FlipPlay
                        </h1>
                        <p className="text-xs text-neutral-400 mt-1">
                            Gabung komunitas dan mulai lacak tontonan anime & manga kamu
                        </p>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div>
                            <label className="block text-xs font-semibold text-neutral-300 mb-1.5">
                                Username
                            </label>
                            <input
                                type="text"
                                placeholder="contoh: otaku_pro"
                                value={data.username}
                                onChange={(e) => setData('username', e.target.value)}
                                className="w-full rounded-lg border border-neutral-800 bg-neutral-950 p-2.5 text-xs text-white placeholder-neutral-500 focus:border-red-500 focus:outline-none focus:ring-1 focus:ring-red-500"
                                required
                            />
                            {errors.username && (
                                <p className="text-xs text-red-400 mt-1">{errors.username}</p>
                            )}
                        </div>

                        <div>
                            <label className="block text-xs font-semibold text-neutral-300 mb-1.5">
                                Email
                            </label>
                            <input
                                type="email"
                                placeholder="kamu@email.com"
                                value={data.email}
                                onChange={(e) => setData('email', e.target.value)}
                                className="w-full rounded-lg border border-neutral-800 bg-neutral-950 p-2.5 text-xs text-white placeholder-neutral-500 focus:border-red-500 focus:outline-none focus:ring-1 focus:ring-red-500"
                                required
                            />
                            {errors.email && (
                                <p className="text-xs text-red-400 mt-1">{errors.email}</p>
                            )}
                        </div>

                        <div>
                            <label className="block text-xs font-semibold text-neutral-300 mb-1.5">
                                Kata Sandi (Minimal 6 karakter)
                            </label>
                            <input
                                type="password"
                                placeholder="••••••••"
                                value={data.password}
                                onChange={(e) => setData('password', e.target.value)}
                                className="w-full rounded-lg border border-neutral-800 bg-neutral-950 p-2.5 text-xs text-white placeholder-neutral-500 focus:border-red-500 focus:outline-none focus:ring-1 focus:ring-red-500"
                                required
                            />
                            {errors.password && (
                                <p className="text-xs text-red-400 mt-1">{errors.password}</p>
                            )}
                        </div>

                        <div>
                            <label className="block text-xs font-semibold text-neutral-300 mb-1.5">
                                Konfirmasi Kata Sandi
                            </label>
                            <input
                                type="password"
                                placeholder="••••••••"
                                value={data.password_confirmation}
                                onChange={(e) => setData('password_confirmation', e.target.value)}
                                className="w-full rounded-lg border border-neutral-800 bg-neutral-950 p-2.5 text-xs text-white placeholder-neutral-500 focus:border-red-500 focus:outline-none focus:ring-1 focus:ring-red-500"
                                required
                            />
                        </div>

                        <button
                            type="submit"
                            disabled={processing}
                            className="w-full rounded-lg bg-red-600 py-2.5 text-xs font-bold text-white hover:bg-red-500 transition-colors shadow-sm disabled:opacity-50 mt-2"
                        >
                            {processing ? 'Mendaftarkan...' : 'Daftar Sekarang'}
                        </button>
                    </form>

                    <div className="mt-6 text-center text-xs text-neutral-400 pt-4 border-t border-neutral-800">
                        Sudah punya akun?{' '}
                        <Link href="/login" className="font-semibold text-red-400 hover:underline">
                            Masuk di sini
                        </Link>
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}
