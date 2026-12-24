import { Head } from '@inertiajs/react';

export default function Welcome() {
    return (
        <>
            <Head title="Home" />
            <main className="flex min-h-screen flex-col items-center justify-center bg-gray-50 p-6 text-gray-900 dark:bg-neutral-900 dark:text-neutral-100">
                <div className="w-full max-w-lg rounded-2xl border border-gray-200 bg-white p-8 shadow-sm text-center dark:border-neutral-800 dark:bg-neutral-800">
                    <h1 className="text-2xl font-bold tracking-tight mb-2">
                        Siap Memulai Project! 🚀
                    </h1>
                    <p className="text-sm text-gray-500 mb-6 dark:text-neutral-400">
                        Template bawaan Laravel sudah dibersihkan. Sekarang proyek Laravel + React (Inertia) sudah fresh dan siap kamu gunakan.
                    </p>
                    <div className="rounded-lg bg-gray-100 p-3 text-xs font-mono text-gray-700 dark:bg-neutral-900 dark:text-neutral-300">
                        Mulai edit halaman ini di: <br />
                        <span className="font-semibold text-blue-600 dark:text-blue-400">resources/js/pages/welcome.tsx</span>
                    </div>
                </div>
            </main>
        </>
    );
}
