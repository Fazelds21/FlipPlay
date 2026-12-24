import { Link } from '@inertiajs/react';

export default function Footer() {
    return (
        <footer className="mt-auto border-t border-neutral-800 bg-neutral-950 py-8 text-neutral-400 text-sm">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-4">
                <div className="flex items-center gap-2">
                    <span className="font-bold text-white tracking-tight">FlipPlay</span>
                    <span className="text-neutral-500">•</span>
                    <span>Platform Katalog Anime, Manga & Adaptasi</span>
                </div>
                <div className="flex items-center gap-6 text-xs text-neutral-400">
                    <Link href="/" className="hover:text-white transition-colors">
                        Katalog
                    </Link>
                    <Link href="/contact" className="hover:text-white transition-colors">
                        Bantuan & Saran
                    </Link>
                    <span>© {new Date().getFullYear()} FlipPlay.</span>
                </div>
            </div>
        </footer>
    );
}
