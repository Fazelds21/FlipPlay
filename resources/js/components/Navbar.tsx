import { Link, usePage, router } from '@inertiajs/react';
import { useState } from 'react';
import { clearAuthSession } from '@/lib/api';
import { SharedProps } from '@/types';

export default function Navbar() {
    const { auth } = usePage<SharedProps>().props;
    const userRole = (auth.user?.role as string | undefined) ?? undefined;
    const canShowStudio = userRole === 'creator' || userRole === 'admin';
    const studioHref = '/app?tab=studio';
    const [searchQuery, setSearchQuery] = useState('');
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        if (searchQuery.trim()) {
            router.get('/', { search: searchQuery.trim() }, { preserveState: true });
        } else {
            router.get('/');
        }
    };

    const handleLogout = (e: React.FormEvent) => {
        e.preventDefault();
        clearAuthSession();
        router.post('/logout');
    };

    return (
        <header className="sticky top-0 z-40 w-full border-b border-neutral-800 bg-neutral-950/90 backdrop-blur-md">
            <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
                {/* Brand / Logo */}
                <div className="flex items-center gap-6 shrink-0">
                    <Link href="/" className="flex items-center gap-2 group">
                        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-red-600 font-bold text-white text-lg tracking-wider transition-transform group-hover:scale-105">
                            F
                        </span>
                        <span className="text-xl font-bold tracking-tight text-white">
                            Flip<span className="text-red-500">Play</span>
                        </span>
                    </Link>

                    {/* Desktop Navigation Links */}
                    <nav className="hidden md:flex items-center gap-1 whitespace-nowrap text-sm font-medium text-neutral-300">
                        <Link
                            href="/"
                            className="rounded-md px-2.5 py-2 transition-colors hover:bg-neutral-800 hover:text-white"
                        >
                            Semua
                        </Link>
                        <Link
                            href="/?type=anime"
                            className="rounded-md px-2.5 py-2 transition-colors hover:bg-neutral-800 hover:text-white"
                        >
                            Anime
                        </Link>
                        <Link
                            href="/?type=manga"
                            className="rounded-md px-2.5 py-2 transition-colors hover:bg-neutral-800 hover:text-white"
                        >
                            Manga
                        </Link>
                        <Link
                            href="/?type=lightnovel"
                            className="rounded-md px-2.5 py-2 transition-colors hover:bg-neutral-800 hover:text-white"
                        >
                            Light Novel
                        </Link>
                        <Link
                            href="/contact"
                            className="rounded-md px-2.5 py-2 transition-colors hover:bg-neutral-800 hover:text-white"
                        >
                            Kontak
                        </Link>
                        {canShowStudio && (
                            <Link
                                href={studioHref}
                                className="rounded-md bg-red-600/15 px-2.5 py-2 text-red-400 transition-colors hover:bg-red-600/25 hover:text-red-300"
                            >
                                Creator Studio
                            </Link>
                        )}
                    </nav>
                </div>

                {/* Search Bar */}
                <div className="hidden xl:block w-56 shrink-0">
                    <form onSubmit={handleSearch} className="relative">
                        <input
                            type="text"
                            placeholder="Cari anime, manga..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="w-full rounded-lg border border-neutral-800 bg-neutral-900 px-3.5 py-1.5 pl-9 text-sm text-neutral-100 placeholder-neutral-500 transition-colors focus:border-red-500 focus:outline-none focus:ring-1 focus:ring-red-500"
                        />
                        <svg
                            className="absolute left-3 top-2.5 h-4 w-4 text-neutral-500"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                        >
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                            />
                        </svg>
                    </form>
                </div>

                {/* Right Side: Auth / User Menu */}
                <div className="hidden md:flex items-center gap-3 shrink-0 whitespace-nowrap">
                    {auth.user ? (
                        <div className="flex items-center gap-3">
                            <Link
                                href="/library"
                                className="flex items-center gap-1.5 rounded-lg border border-neutral-700 bg-neutral-900 px-3 py-1.5 text-xs font-semibold text-neutral-200 transition-colors hover:bg-neutral-800 hover:text-white"
                            >
                                <svg className="h-4 w-4 text-red-500" fill="currentColor" viewBox="0 0 20 20">
                                    <path d="M5 4a2 2 0 012-2h6a2 2 0 012 2v14l-5-2.5L5 18V4z" />
                                </svg>
                                <span>Perpustakaan Saya</span>
                            </Link>

                            <div className="flex items-center gap-2 pl-2 border-l border-neutral-800">
                                <img
                                    src={auth.user.avatar_url || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150'}
                                    alt={auth.user.username}
                                    className="h-7 w-7 rounded-full object-cover border border-neutral-700"
                                />
                                <span className="text-sm font-medium text-neutral-200">
                                    {auth.user.username}
                                </span>
                                <button
                                    onClick={handleLogout}
                                    className="ml-2 text-xs text-neutral-400 hover:text-red-400 transition-colors"
                                    title="Logout"
                                >
                                    Keluar
                                </button>
                            </div>
                        </div>
                    ) : (
                        <div className="flex items-center gap-2">
                            <Link
                                href="/login"
                                className="rounded-lg px-3.5 py-1.5 text-sm font-medium text-neutral-300 hover:bg-neutral-800 hover:text-white transition-colors"
                            >
                                Masuk
                            </Link>
                            <Link
                                href="/register"
                                className="rounded-lg bg-red-600 px-3.5 py-1.5 text-sm font-semibold text-white hover:bg-red-500 transition-colors shadow-sm"
                            >
                                Daftar
                            </Link>
                        </div>
                    )}
                </div>

                {/* Mobile menu button */}
                <div className="flex md:hidden items-center">
                    <button
                        onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                        className="rounded-lg p-2 text-neutral-400 hover:bg-neutral-800 hover:text-white"
                    >
                        <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            {isMobileMenuOpen ? (
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            ) : (
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                            )}
                        </svg>
                    </button>
                </div>
            </div>

            {/* Mobile Dropdown */}
            {isMobileMenuOpen && (
                <div className="md:hidden border-b border-neutral-800 bg-neutral-950 px-4 pt-2 pb-4 space-y-2">
                    <form onSubmit={handleSearch} className="mb-3">
                        <input
                            type="text"
                            placeholder="Cari anime, manga..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="w-full rounded-lg border border-neutral-800 bg-neutral-900 px-3 py-1.5 text-sm text-neutral-100 placeholder-neutral-500"
                        />
                    </form>
                    <Link href="/" className="block py-1.5 text-sm text-neutral-300 hover:text-white">
                        Semua
                    </Link>
                    <Link href="/?type=anime" className="block py-1.5 text-sm text-neutral-300 hover:text-white">
                        Anime
                    </Link>
                    <Link href="/?type=manga" className="block py-1.5 text-sm text-neutral-300 hover:text-white">
                        Manga
                    </Link>
                    <Link href="/?type=lightnovel" className="block py-1.5 text-sm text-neutral-300 hover:text-white">
                        Light Novel
                    </Link>
                    <Link href="/contact" className="block py-1.5 text-sm text-neutral-300 hover:text-white">
                        Kontak
                    </Link>
                    {canShowStudio && (
                        <Link href={studioHref} className="block py-1.5 text-sm font-medium text-red-400 hover:text-red-300">
                            Creator Studio
                        </Link>
                    )}

                    <div className="pt-2 border-t border-neutral-800">
                        {auth.user ? (
                            <div className="flex items-center justify-between">
                                <Link href="/library" className="text-sm font-semibold text-red-400">
                                    Perpustakaan ({auth.user.username})
                                </Link>
                                <button onClick={handleLogout} className="text-xs text-neutral-400 hover:text-white">
                                    Keluar
                                </button>
                            </div>
                        ) : (
                            <div className="flex gap-2 pt-2">
                                <Link href="/login" className="flex-1 text-center py-1.5 text-sm border border-neutral-700 rounded-lg text-white">
                                    Masuk
                                </Link>
                                <Link href="/register" className="flex-1 text-center py-1.5 text-sm bg-red-600 rounded-lg text-white font-semibold">
                                    Daftar
                                </Link>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </header>
    );
}
