import { Head, Link, useForm } from '@inertiajs/react';
import AppLayout from '@/layouts/AppLayout';

export default function Login() {
    const { data, setData, post, processing, errors } = useForm({
        email: '',
        password: '',
        remember: true,
    });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        post('/login');
    };

    // Quick demo login helper for convenience
    const fillDemo = (role: 'admin' | 'user') => {
        if (role === 'admin') {
            setData({
                email: 'admin@flipplay.id',
                password: 'password123',
                remember: true,
            });
        } else {
            setData({
                email: 'alex@example.com',
                password: 'password123',
                remember: true,
            });
        }
    };

    return (
        <AppLayout>
            <Head title="Masuk ke Akun - FlipPlay" />

            <div className="mx-auto max-w-md px-4 pt-12 sm:pt-16">
                <div className="rounded-2xl border border-neutral-800 bg-neutral-900/70 p-6 sm:p-8 shadow-2xl shadow-black/60">
                    <div className="text-center mb-6">
                        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-600 font-bold text-white text-xl tracking-wider mx-auto mb-3">
                            F
                        </span>
                        <h1 className="text-xl font-bold tracking-tight text-white">
                            Masuk ke Akun FlipPlay
                        </h1>
                        <p className="text-xs text-neutral-400 mt-1">
                            Lanjutkan melacak progres tontonan dan bacaan kamu
                        </p>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div>
                            <label className="block text-xs font-semibold text-neutral-300 mb-1.5">
                                Email atau Username
                            </label>
                            <input
                                type="text"
                                placeholder="nama@email.com atau username"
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
                                Kata Sandi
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

                        <div className="flex items-center justify-between text-xs pt-1">
                            <label className="flex items-center gap-2 cursor-pointer text-neutral-300">
                                <input
                                    type="checkbox"
                                    checked={data.remember}
                                    onChange={(e) => setData('remember', e.target.checked)}
                                    className="rounded border-neutral-800 bg-neutral-950 text-red-600 focus:ring-0"
                                />
                                <span>Ingat saya</span>
                            </label>
                        </div>

                        <button
                            type="submit"
                            disabled={processing}
                            className="w-full rounded-lg bg-red-600 py-2.5 text-xs font-bold text-white hover:bg-red-500 transition-colors shadow-sm disabled:opacity-50"
                        >
                            {processing ? 'Memproses...' : 'Masuk ke Akun'}
                        </button>
                    </form>

                    {/* Quick Demo Credentials Box */}
                    <div className="mt-6 pt-5 border-t border-neutral-800 text-xs">
                        <span className="text-neutral-500 font-medium block mb-2">Akun Demo Cepat:</span>
                        <div className="flex gap-2">
                            <button
                                type="button"
                                onClick={() => fillDemo('admin')}
                                className="flex-1 rounded-md border border-neutral-800 bg-neutral-950/80 py-1.5 text-[11px] text-neutral-300 hover:border-neutral-700 hover:text-white"
                            >
                                Akun Admin
                            </button>
                            <button
                                type="button"
                                onClick={() => fillDemo('user')}
                                className="flex-1 rounded-md border border-neutral-800 bg-neutral-950/80 py-1.5 text-[11px] text-neutral-300 hover:border-neutral-700 hover:text-white"
                            >
                                Akun Pengguna (Alex)
                            </button>
                        </div>
                    </div>

                    <div className="mt-6 text-center text-xs text-neutral-400">
                        Belum punya akun?{' '}
                        <Link href="/register" className="font-semibold text-red-400 hover:underline">
                            Daftar di sini
                        </Link>
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}
