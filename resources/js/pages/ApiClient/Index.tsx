import { Head, Link } from '@inertiajs/react';
import { useCallback, useEffect, useState } from 'react';
import {
    ApiError,
    ApiGenre,
    ApiMedia,
    ApiUser,
    ApiVisitHistory,
    apiFetch,
    clearAuthSession,
    getStoredToken,
    getStoredUser,
    issueJwtFromWebSession,
    logoutWebSession,
    saveAuthSession,
    syncWebSessionWithJwt,
} from '@/lib/api';
import { AURA_OPTIONS, AuraKey, filterMediaBySearchAndAura } from '@/lib/discovery';

type ActiveTab = 'catalog' | 'collection' | 'history' | 'studio' | 'login' | 'register';

interface AuthApiResponse {
    success: boolean;
    message: string;
    data: ApiUser;
    authorization: {
        access_token: string;
        token_type: string;
        expires_in: number;
    };
}

interface MediaListResponse {
    data: ApiMedia[];
    meta?: {
        current_page: number;
        last_page: number;
        total: number;
    };
}

function resolveInitialTab(): ActiveTab {
    if (typeof window === 'undefined') return 'catalog';
    const param = new URLSearchParams(window.location.search).get('tab');
    const valid: ActiveTab[] = ['catalog', 'collection', 'history', 'studio', 'login', 'register'];
    return valid.includes(param as ActiveTab) ? (param as ActiveTab) : 'catalog';
}

export default function ApiClientIndex() {
    const [tab, setTab] = useState<ActiveTab>(resolveInitialTab);
    const [user, setUser] = useState<ApiUser | null>(() => getStoredUser());
    const [token, setToken] = useState<string | null>(() => getStoredToken());
    const [toast, setToast] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

    // Katalog state
    const [mediaList, setMediaList] = useState<ApiMedia[]>([]);
    const [genres, setGenres] = useState<ApiGenre[]>([]);
    const [catalogLoading, setCatalogLoading] = useState(false);
    const [catalogError, setCatalogError] = useState<string | null>(null);
    const [search, setSearch] = useState('');
    const [typeFilter, setTypeFilter] = useState('');
    const [catalogAura, setCatalogAura] = useState<AuraKey | null>(null);

    // Koleksi state
    const [collection, setCollection] = useState<ApiMedia[]>([]);
    const [collectionLoading, setCollectionLoading] = useState(false);
    const [collectionError, setCollectionError] = useState<string | null>(null);
    const [savingFavoriteId, setSavingFavoriteId] = useState<number | null>(null);

    // Riwayat Kunjungan & Detail Media state
    const [histories, setHistories] = useState<ApiVisitHistory[]>([]);
    const [historyLoading, setHistoryLoading] = useState(false);
    const [historyError, setHistoryError] = useState<string | null>(null);
    const [detailMedia, setDetailMedia] = useState<ApiMedia | null>(null);
    const [detailLoading, setDetailLoading] = useState(false);
    const [detailError, setDetailError] = useState<string | null>(null);

    // Creator Studio state
    const [studioMedia, setStudioMedia] = useState<ApiMedia[]>([]);
    const [studioLoading, setStudioLoading] = useState(false);
    const [studioError, setStudioError] = useState<string | null>(null);
    const [studioSearch, setStudioSearch] = useState('');
    const [studioAura, setStudioAura] = useState<AuraKey | null>(null);
    const [editingMedia, setEditingMedia] = useState<ApiMedia | null>(null);
    const [studioSubmitting, setStudioSubmitting] = useState(false);
    const [studioFieldErrors, setStudioFieldErrors] = useState<Record<string, string[]>>({});
    const [studioFormError, setStudioFormError] = useState<string | null>(null);

    // Auth form state
    const [authLoading, setAuthLoading] = useState(false);
    const [authError, setAuthError] = useState<string | null>(null);
    const [authFieldErrors, setAuthFieldErrors] = useState<Record<string, string[]>>({});
    const [upgrading, setUpgrading] = useState(false);
    const [loggingOut, setLoggingOut] = useState(false);

    const isCreatorOrAdmin = user?.role === 'creator' || user?.role === 'admin';
    const filteredCatalog = filterMediaBySearchAndAura(mediaList, search, catalogAura);
    const filteredStudio = filterMediaBySearchAndAura(studioMedia, studioSearch, studioAura);

    const showToast = (type: 'success' | 'error', text: string) => {
        setToast({ type, text });
        setTimeout(() => setToast(null), 4000);
    };

    const loadCatalog = useCallback(async () => {
        setCatalogLoading(true);
        setCatalogError(null);
        try {
            const params = new URLSearchParams();
            if (typeFilter) params.set('type', typeFilter);
            params.set('per_page', '50');

            const res = await apiFetch<MediaListResponse>(`/media?${params.toString()}`);
            setMediaList(res.data ?? []);
        } catch (err) {
            setCatalogError(err instanceof Error ? err.message : 'Gagal memuat katalog media.');
        } finally {
            setCatalogLoading(false);
        }
    }, [typeFilter]);

    const loadGenres = useCallback(async () => {
        try {
            const res = await apiFetch<{ data: ApiGenre[] }>('/genres');
            setGenres(res.data ?? []);
        } catch {
            // Abaikan error non-kritis untuk daftar genre
        }
    }, []);

    const loadCollection = useCallback(async () => {
        if (!user || !token) return;
        setCollectionLoading(true);
        setCollectionError(null);
        try {
            const res = await apiFetch<MediaListResponse>(`/users/${user.id}/collection`);
            setCollection(res.data ?? []);
        } catch (err) {
            if (err instanceof ApiError && err.status === 401) {
                setUser(null);
                setToken(null);
            }
            setCollectionError(err instanceof Error ? err.message : 'Gagal memuat koleksi.');
        } finally {
            setCollectionLoading(false);
        }
    }, [user, token]);

    const loadStudioMedia = useCallback(async () => {
        if (!token) return;
        setStudioLoading(true);
        setStudioError(null);
        try {
            const res = await apiFetch<MediaListResponse>('/creator/studio/media?per_page=24');
            setStudioMedia(res.data ?? []);
        } catch (err) {
            if (err instanceof ApiError && err.status === 401) {
                setUser(null);
                setToken(null);
            }
            setStudioError(err instanceof Error ? err.message : 'Gagal memuat konten Creator Studio.');
        } finally {
            setStudioLoading(false);
        }
    }, [token]);

    const loadHistory = useCallback(async () => {
        if (!token) return;
        setHistoryLoading(true);
        setHistoryError(null);
        try {
            const res = await apiFetch<{ data: ApiVisitHistory[] }>('/visit-history');
            setHistories(res.data ?? []);
        } catch (err) {
            if (err instanceof ApiError && err.status === 401) {
                setUser(null);
                setToken(null);
            }
            setHistoryError(err instanceof Error ? err.message : 'Gagal memuat riwayat kunjungan.');
        } finally {
            setHistoryLoading(false);
        }
    }, [token]);

    const openMediaDetail = async (mediaId: number) => {
        setDetailLoading(true);
        setDetailError(null);
        setDetailMedia(null);
        try {
            // Memanggil GET /api/media/{id} otomatis mencatat riwayat kunjungan di backend
            const res = await apiFetch<{ data: ApiMedia }>(`/media/${mediaId}`);
            setDetailMedia(res.data);
            if (tab === 'history' && token) {
                loadHistory();
            }
        } catch (err) {
            setDetailError(err instanceof Error ? err.message : 'Gagal memuat detail media.');
        } finally {
            setDetailLoading(false);
        }
    };

    const handleRemoveHistory = async (mediaId: number) => {
        try {
            await apiFetch(`/visit-history/${mediaId}`, { method: 'DELETE' });
            setHistories((prev) => prev.filter((item) => item.media_id !== mediaId));
            showToast('success', 'Media dihapus dari riwayat kunjungan.');
        } catch (err) {
            showToast('error', err instanceof Error ? err.message : 'Gagal menghapus riwayat.');
        }
    };

    // Sinkronisasi profil aktif saat halaman pertama dibuka
    useEffect(() => {
        const storedToken = getStoredToken();
        if (storedToken) {
            apiFetch<{ data: ApiUser }>('/me')
                .then((res) => {
                    setUser(res.data);
                    setToken(storedToken);
                    saveAuthSession(storedToken, res.data);
                })
                .catch(() => {
                    clearAuthSession();
                    setUser(null);
                    setToken(null);
                });
            return;
        }

        // Bila user sudah login lewat Web Utama (/login), sinkronkan JWT otomatis
        issueJwtFromWebSession().then((session) => {
            if (!session) return;
            saveAuthSession(session.token, session.user);
            setToken(session.token);
            setUser(session.user);
        });
    }, []);

    useEffect(() => {
        loadCatalog();
    }, [loadCatalog]);

    useEffect(() => {
        loadGenres();
    }, [loadGenres]);

    useEffect(() => {
        if (tab === 'collection' && user && token) {
            loadCollection();
        }
        if (tab === 'history' && user && token) {
            loadHistory();
        }
        if (tab === 'studio' && isCreatorOrAdmin && token) {
            loadStudioMedia();
        }
    }, [tab, user, token, isCreatorOrAdmin, loadCollection, loadHistory, loadStudioMedia]);

    const handleLogin = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setAuthLoading(true);
        setAuthError(null);
        setAuthFieldErrors({});

        const formData = new FormData(e.currentTarget);
        try {
            const res = await apiFetch<AuthApiResponse>('/auth/login', {
                method: 'POST',
                body: JSON.stringify({
                    login: formData.get('login'),
                    password: formData.get('password'),
                }),
            });
            saveAuthSession(res.authorization.access_token, res.data);
            await syncWebSessionWithJwt(res.authorization.access_token);
            setToken(res.authorization.access_token);
            setUser(res.data);
            showToast('success', `Selamat datang, ${res.data.username} (${res.data.role})`);
            setTab(res.data.role === 'creator' || res.data.role === 'admin' ? 'studio' : 'catalog');
        } catch (err) {
            if (err instanceof ApiError) {
                setAuthError(err.message);
                setAuthFieldErrors(err.errors);
            } else {
                setAuthError('Gagal terhubung ke server.');
            }
        } finally {
            setAuthLoading(false);
        }
    };

    const handleRegister = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setAuthLoading(true);
        setAuthError(null);
        setAuthFieldErrors({});

        const formData = new FormData(e.currentTarget);
        try {
            const res = await apiFetch<AuthApiResponse>('/auth/register', {
                method: 'POST',
                body: JSON.stringify({
                    username: formData.get('username'),
                    email: formData.get('email'),
                    password: formData.get('password'),
                    password_confirmation: formData.get('password_confirmation'),
                }),
            });
            saveAuthSession(res.authorization.access_token, res.data);
            await syncWebSessionWithJwt(res.authorization.access_token);
            setToken(res.authorization.access_token);
            setUser(res.data);
            showToast('success', 'Registrasi berhasil! Token JWT tersimpan.');
            setTab('catalog');
        } catch (err) {
            if (err instanceof ApiError) {
                setAuthError(err.message);
                setAuthFieldErrors(err.errors);
            } else {
                setAuthError('Gagal terhubung ke server.');
            }
        } finally {
            setAuthLoading(false);
        }
    };

    const handleLogout = async () => {
        setLoggingOut(true);
        try {
            await apiFetch('/auth/logout', { method: 'POST' });
        } catch {
            // Tetap bersihkan token lokal meskipun token sudah kedaluwarsa di server
        } finally {
            clearAuthSession();
            await logoutWebSession();
            setToken(null);
            setUser(null);
            setCollection([]);
            setHistories([]);
            setStudioMedia([]);
            setLoggingOut(false);
            setTab('catalog');
            showToast('success', 'Logout berhasil. Token JWT telah dihapus.');
        }
    };

    const handleUpgradeToCreator = async () => {
        setUpgrading(true);
        try {
            const res = await apiFetch<AuthApiResponse>('/creator/upgrade', { method: 'POST' });
            saveAuthSession(res.authorization.access_token, res.data);
            await syncWebSessionWithJwt(res.authorization.access_token);
            setToken(res.authorization.access_token);
            setUser(res.data);
            showToast('success', 'Akun berhasil di-upgrade menjadi Creator!');
            setTab('studio');
        } catch (err) {
            showToast('error', err instanceof Error ? err.message : 'Gagal upgrade role.');
        } finally {
            setUpgrading(false);
        }
    };

    const handleAddToCollection = async (mediaId: number) => {
        if (!user) {
            setTab('login');
            showToast('error', 'Silakan login terlebih dahulu untuk menyimpan ke koleksi.');
            return;
        }
        setSavingFavoriteId(mediaId);
        try {
            await apiFetch(`/users/${user.id}/collection`, {
                method: 'POST',
                body: JSON.stringify({ media_id: mediaId, status: 'watching' }),
            });
            showToast('success', 'Berhasil ditambahkan ke koleksi!');
            if (tab === 'collection') loadCollection();
        } catch (err) {
            if (err instanceof ApiError && err.errors.media_id) {
                showToast('error', err.errors.media_id[0]);
            } else {
                showToast('error', err instanceof Error ? err.message : 'Gagal menambah ke koleksi.');
            }
        } finally {
            setSavingFavoriteId(null);
        }
    };

    const handleRemoveFromCollection = async (mediaId: number) => {
        if (!user) return;
        try {
            await apiFetch(`/users/${user.id}/collection/${mediaId}`, { method: 'DELETE' });
            setCollection((prev) => prev.filter((item) => item.id !== mediaId));
            showToast('success', 'Media dihapus dari koleksi.');
        } catch (err) {
            showToast('error', err instanceof Error ? err.message : 'Gagal menghapus dari koleksi.');
        }
    };

    const handleStudioSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setStudioSubmitting(true);
        setStudioFieldErrors({});
        setStudioFormError(null);

        const formEl = e.currentTarget;
        const formData = new FormData(formEl);

        // Checkbox is_published dikirim eksplisit sebagai '1' atau '0'
        const isPublished = (formEl.elements.namedItem('is_published') as HTMLInputElement)?.checked;
        formData.set('is_published', isPublished ? '1' : '0');

        // Hapus input file kosong agar tidak memicu validasi file
        const coverInput = formEl.elements.namedItem('cover_image') as HTMLInputElement;
        if (!coverInput?.files?.length) formData.delete('cover_image');
        const bannerInput = formEl.elements.namedItem('banner_image') as HTMLInputElement;
        if (!bannerInput?.files?.length) formData.delete('banner_image');

        try {
            if (editingMedia) {
                // Method spoofing _method=PATCH untuk multipart/form-data di Laravel
                formData.append('_method', 'PATCH');
                await apiFetch(`/creator/studio/media/${editingMedia.id}`, {
                    method: 'POST',
                    body: formData,
                });
                showToast('success', 'Konten berhasil diperbarui!');
                setEditingMedia(null);
            } else {
                await apiFetch('/creator/studio/media', {
                    method: 'POST',
                    body: formData,
                });
                showToast('success', 'Konten baru berhasil ditambahkan!');
                formEl.reset();
            }

            await Promise.all([loadStudioMedia(), loadCatalog()]);
        } catch (err) {
            if (err instanceof ApiError) {
                setStudioFormError(err.message);
                setStudioFieldErrors(err.errors);
            } else {
                setStudioFormError('Gagal mengirim data ke server.');
            }
        } finally {
            setStudioSubmitting(false);
        }
    };

    const handleDeleteStudioMedia = async (id: number) => {
        if (!confirm('Hapus konten ini dari Creator Studio?')) return;
        try {
            await apiFetch(`/creator/studio/media/${id}`, { method: 'DELETE' });
            setStudioMedia((prev) => prev.filter((m) => m.id !== id));
            showToast('success', 'Konten berhasil dihapus.');
            loadCatalog();
        } catch (err) {
            showToast('error', err instanceof Error ? err.message : 'Gagal menghapus konten.');
        }
    };

    return (
        <div className="min-h-screen bg-neutral-950 text-neutral-100">
            <Head title="FlipPlay API Client & Creator Studio" />

            {/* Top Navbar */}
            <header className="sticky top-0 z-30 border-b border-neutral-800 bg-neutral-950/95 backdrop-blur">
                <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
                    <div className="flex items-center gap-6">
                        <button
                            type="button"
                            onClick={() => setTab('catalog')}
                            className="flex items-center gap-2 text-left"
                        >
                            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-red-600 font-bold text-white">
                                F
                            </span>
                            <div>
                                <span className="text-lg font-bold tracking-tight text-white">
                                    Flip<span className="text-red-500">Play</span>
                                </span>
                            </div>
                        </button>

                        <nav className="flex items-center gap-1 text-sm font-medium">
                            <button
                                type="button"
                                onClick={() => setTab('catalog')}
                                className={`rounded-md px-3 py-1.5 transition ${
                                    tab === 'catalog'
                                        ? 'bg-neutral-800 text-white'
                                        : 'text-neutral-400 hover:text-white'
                                }`}
                            >
                                Katalog
                            </button>

                            {user && (
                                <>
                                    <button
                                        type="button"
                                        onClick={() => setTab('collection')}
                                        className={`rounded-md px-3 py-1.5 transition ${
                                            tab === 'collection'
                                                ? 'bg-neutral-800 text-white'
                                                : 'text-neutral-400 hover:text-white'
                                        }`}
                                    >
                                        Koleksi Saya
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setTab('history')}
                                        className={`rounded-md px-3 py-1.5 transition ${
                                            tab === 'history'
                                                ? 'bg-neutral-800 text-white'
                                                : 'text-neutral-400 hover:text-white'
                                        }`}
                                    >
                                        Riwayat Kunjungan
                                    </button>
                                </>
                            )}

                            {/* Role-based UI: Creator Studio hanya muncul untuk creator / admin */}
                            {isCreatorOrAdmin && (
                                <button
                                    type="button"
                                    onClick={() => setTab('studio')}
                                    className={`rounded-md px-3 py-1.5 transition ${
                                        tab === 'studio'
                                            ? 'bg-red-600 text-white'
                                            : 'bg-red-600/15 text-red-400 hover:bg-red-600/25'
                                    }`}
                                >
                                    Creator Studio
                                </button>
                            )}
                        </nav>
                    </div>

                    <div className="flex items-center gap-2 text-sm">
                        <Link
                            href="/"
                            className="rounded-md border border-neutral-800 px-2.5 py-1.5 text-xs text-neutral-400 hover:border-neutral-700 hover:text-white"
                        >
                            Web Utama
                        </Link>

                        {user ? (
                            <div className="flex items-center gap-2">
                                <div className="hidden sm:flex items-center gap-2 rounded-md border border-neutral-800 bg-neutral-900 px-2.5 py-1">
                                    <span className="text-xs font-medium text-white">{user.username}</span>
                                    <span
                                        className={`rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase ${
                                            user.role === 'admin'
                                                ? 'bg-amber-500/20 text-amber-300'
                                                : user.role === 'creator'
                                                  ? 'bg-red-500/20 text-red-300'
                                                  : 'bg-neutral-700 text-neutral-300'
                                        }`}
                                    >
                                        {user.role}
                                    </span>
                                </div>

                                {user.role === 'user' && (
                                    <button
                                        type="button"
                                        disabled={upgrading}
                                        onClick={handleUpgradeToCreator}
                                        className="rounded-md bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-500 disabled:opacity-50"
                                    >
                                        {upgrading ? 'Memproses...' : 'Jadi Creator'}
                                    </button>
                                )}

                                <button
                                    type="button"
                                    disabled={loggingOut}
                                    onClick={handleLogout}
                                    className="rounded-md border border-neutral-700 px-3 py-1.5 text-xs font-medium text-neutral-200 hover:bg-neutral-800 disabled:opacity-50"
                                >
                                    {loggingOut ? 'Keluar...' : 'Logout'}
                                </button>
                            </div>
                        ) : (
                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    onClick={() => {
                                        setAuthError(null);
                                        setAuthFieldErrors({});
                                        setTab('login');
                                    }}
                                    className="rounded-md border border-neutral-700 px-3 py-1.5 text-xs font-medium text-neutral-200 hover:bg-neutral-800"
                                >
                                    Masuk
                                </button>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setAuthError(null);
                                        setAuthFieldErrors({});
                                        setTab('register');
                                    }}
                                    className="rounded-md bg-red-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-500"
                                >
                                    Daftar
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            </header>

            {/* Toast Notification */}
            {toast && (
                <div className="fixed right-4 bottom-4 z-50">
                    <div
                        className={`rounded-lg border px-4 py-2.5 text-sm font-medium shadow-lg ${
                            toast.type === 'success'
                                ? 'border-emerald-700 bg-emerald-950/95 text-emerald-200'
                                : 'border-red-700 bg-red-950/95 text-red-200'
                        }`}
                    >
                        {toast.text}
                    </div>
                </div>
            )}

            <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
                {/* ==================== TAB: KATALOG PUBLIK ==================== */}
                {tab === 'catalog' && (
                    <section>
                        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                            <div>
                                <h1 className="text-2xl font-bold text-white">Katalog Media FlipPlay</h1>
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                                <input
                                    type="text"
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    placeholder="Unified Search: ketik judul..."
                                    className="rounded-md border border-neutral-800 bg-neutral-900 px-3 py-1.5 text-sm text-white placeholder-neutral-500 focus:border-red-500 focus:outline-none"
                                />
                                <select
                                    value={typeFilter}
                                    onChange={(e) => setTypeFilter(e.target.value)}
                                    className="rounded-md border border-neutral-800 bg-neutral-900 px-3 py-1.5 text-sm text-white focus:border-red-500 focus:outline-none"
                                >
                                    <option value="">Semua Tipe</option>
                                    <option value="anime">Anime</option>
                                    <option value="manga">Manga</option>
                                    <option value="lightnovel">Light Novel</option>
                                    <option value="drama">Drama</option>
                                </select>
                            </div>
                        </div>

                        {/* Aura-Based Discovery (User Catalog) */}
                        <div className="mb-6 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-neutral-800 bg-neutral-900/50 px-3.5 py-2.5">
                            <div className="flex flex-wrap items-center gap-1.5">
                                <span className="mr-1 text-xs font-medium text-neutral-400">Aura Discovery:</span>
                                {AURA_OPTIONS.map((aura) => (
                                    <button
                                        key={aura.key}
                                        type="button"
                                        title={aura.description}
                                        onClick={() =>
                                            setCatalogAura((prev) => (prev === aura.key ? null : aura.key))
                                        }
                                        className={`rounded-md px-2.5 py-1 text-xs font-medium transition ${
                                            catalogAura === aura.key
                                                ? 'bg-red-600 text-white'
                                                : 'border border-neutral-800 bg-neutral-950 text-neutral-300 hover:border-neutral-700 hover:text-white'
                                        }`}
                                    >
                                        {aura.label}
                                    </button>
                                ))}
                            </div>
                            <span className="text-xs text-neutral-400">
                                Menampilkan <b className="text-white">{filteredCatalog.length}</b> judul
                            </span>
                        </div>

                        {catalogLoading && (
                            <div className="rounded-lg border border-neutral-800 bg-neutral-900/50 p-8 text-center text-sm text-neutral-400">
                                Memuat data katalog dari API...
                            </div>
                        )}

                        {catalogError && (
                            <div className="flex items-center justify-between rounded-lg border border-red-800 bg-red-950/40 p-4 text-sm text-red-200">
                                <span>{catalogError}</span>
                                <button
                                    type="button"
                                    onClick={loadCatalog}
                                    className="rounded bg-red-600 px-3 py-1 text-xs font-medium text-white hover:bg-red-500"
                                >
                                    Coba Lagi
                                </button>
                            </div>
                        )}

                        {!catalogLoading && !catalogError && filteredCatalog.length === 0 && (
                            <div className="rounded-lg border border-neutral-800 bg-neutral-900/50 p-8 text-center text-sm text-neutral-400">
                                Tidak ada media yang cocok dengan filter saat ini.
                            </div>
                        )}

                        {!catalogLoading && !catalogError && filteredCatalog.length > 0 && (
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                                {filteredCatalog.map((item) => (
                                    <article
                                        key={item.id}
                                        className="flex flex-col overflow-hidden rounded-lg border border-neutral-800 bg-neutral-900"
                                    >
                                        <button
                                            type="button"
                                            onClick={() => openMediaDetail(item.id)}
                                            className="relative aspect-[3/4] w-full bg-neutral-800 text-left focus:outline-none"
                                        >
                                            {item.cover_url || item.cover_image ? (
                                                <img
                                                    src={item.cover_url || item.cover_image || ''}
                                                    alt={item.title}
                                                    className="h-full w-full object-cover transition-transform duration-200 hover:scale-105"
                                                />
                                            ) : (
                                                <div className="flex h-full items-center justify-center text-xs text-neutral-500">
                                                    Tidak ada cover
                                                </div>
                                            )}
                                            <span className="absolute top-2 left-2 rounded bg-black/75 px-2 py-0.5 text-[11px] font-medium uppercase text-white">
                                                {item.type}
                                            </span>
                                        </button>

                                        <div className="flex flex-1 flex-col justify-between p-3">
                                            <div>
                                                <button
                                                    type="button"
                                                    onClick={() => openMediaDetail(item.id)}
                                                    className="line-clamp-1 text-left font-semibold text-white hover:text-red-400"
                                                >
                                                    {item.title}
                                                </button>
                                                <p className="mt-0.5 text-xs text-neutral-400">
                                                    {item.status} {item.release_year ? `• ${item.release_year}` : ''}
                                                    {item.rating_score ? ` • ★ ${item.rating_score}` : ''}
                                                </p>
                                            </div>

                                            <button
                                                type="button"
                                                disabled={savingFavoriteId === item.id}
                                                onClick={() => handleAddToCollection(item.id)}
                                                className="mt-3 w-full rounded-md border border-neutral-700 bg-neutral-800 px-3 py-1.5 text-xs font-medium text-neutral-200 hover:bg-neutral-700 disabled:opacity-50"
                                            >
                                                {savingFavoriteId === item.id
                                                    ? 'Menyimpan...'
                                                    : '+ Simpan ke Koleksi'}
                                            </button>
                                        </div>
                                    </article>
                                ))}
                            </div>
                        )}
                    </section>
                )}

                {/* ==================== TAB: KOLEKSI SAYA ==================== */}
                {tab === 'collection' && (
                    <section>
                        <h1 className="mb-6 text-2xl font-bold text-white">Koleksi Saya</h1>

                        {!user ? (
                            <div className="rounded-lg border border-neutral-800 bg-neutral-900 p-6 text-sm text-neutral-300">
                                Silakan login terlebih dahulu untuk melihat koleksi pribadi.
                            </div>
                        ) : collectionLoading ? (
                            <div className="rounded-lg border border-neutral-800 bg-neutral-900/50 p-8 text-center text-sm text-neutral-400">
                                Memuat koleksi...
                            </div>
                        ) : collectionError ? (
                            <div className="rounded-lg border border-red-800 bg-red-950/40 p-4 text-sm text-red-200">
                                {collectionError}
                            </div>
                        ) : collection.length === 0 ? (
                            <div className="rounded-lg border border-neutral-800 bg-neutral-900/50 p-8 text-center text-sm text-neutral-400">
                                Koleksimu masih kosong. Tambahkan media dari halaman Katalog.
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                                {collection.map((item) => (
                                    <article
                                        key={item.id}
                                        className="flex flex-col overflow-hidden rounded-lg border border-neutral-800 bg-neutral-900"
                                    >
                                        <div className="aspect-[3/4] w-full bg-neutral-800">
                                            {item.cover_url || item.cover_image ? (
                                                <img
                                                    src={item.cover_url || item.cover_image || ''}
                                                    alt={item.title}
                                                    className="h-full w-full object-cover"
                                                />
                                            ) : (
                                                <div className="flex h-full items-center justify-center text-xs text-neutral-500">
                                                    Tidak ada cover
                                                </div>
                                            )}
                                        </div>
                                        <div className="flex flex-1 flex-col justify-between p-3">
                                            <div>
                                                <h2 className="line-clamp-1 font-semibold text-white">
                                                    {item.title}
                                                </h2>
                                                <p className="mt-0.5 text-xs text-neutral-400">
                                                    Status: {item.collection_details?.status ?? 'watching'}
                                                </p>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() => handleRemoveFromCollection(item.id)}
                                                className="mt-3 w-full rounded-md border border-red-800/60 bg-red-950/40 px-3 py-1.5 text-xs font-medium text-red-300 hover:bg-red-900/40"
                                            >
                                                Hapus dari Koleksi
                                            </button>
                                        </div>
                                    </article>
                                ))}
                            </div>
                        )}
                    </section>
                )}

                {/* ==================== TAB: CREATOR STUDIO ==================== */}
                {tab === 'studio' && (
                    <section>
                        {!isCreatorOrAdmin ? (
                            <div className="rounded-lg border border-red-800 bg-red-950/40 p-6">
                                <h2 className="text-lg font-semibold text-red-200">
                                    403 Forbidden — Akses Creator Studio Ditolak
                                </h2>
                                <p className="mt-1 text-sm text-red-300/90">
                                    Halaman ini hanya dapat diakses oleh pengguna dengan role <code>creator</code>{' '}
                                    atau <code>admin</code>.
                                </p>
                                {user?.role === 'user' && (
                                    <button
                                        type="button"
                                        onClick={handleUpgradeToCreator}
                                        disabled={upgrading}
                                        className="mt-4 rounded-md bg-emerald-600 px-4 py-2 text-xs font-medium text-white hover:bg-emerald-500"
                                    >
                                        {upgrading ? 'Memproses...' : 'Upgrade Akun ke Creator'}
                                    </button>
                                )}
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                                {/* Form Tambah / Edit Konten (FormData + File Upload) */}
                                <div className="lg:col-span-5">
                                    <div className="rounded-lg border border-neutral-800 bg-neutral-900 p-5">
                                        <div className="mb-4 flex items-center justify-between">
                                            <h2 className="text-lg font-semibold text-white">
                                                {editingMedia ? `Edit: ${editingMedia.title}` : 'Tambah Konten Baru'}
                                            </h2>
                                            {editingMedia && (
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setEditingMedia(null);
                                                        setStudioFieldErrors({});
                                                        setStudioFormError(null);
                                                    }}
                                                    className="text-xs text-neutral-400 hover:text-white"
                                                >
                                                    Batal Edit
                                                </button>
                                            )}
                                        </div>

                                        {studioFormError && (
                                            <div className="mb-4 rounded-md border border-red-800 bg-red-950/50 px-3 py-2 text-xs text-red-200">
                                                {studioFormError}
                                            </div>
                                        )}

                                        <form
                                            key={editingMedia ? `edit-${editingMedia.id}` : 'create'}
                                            onSubmit={handleStudioSubmit}
                                            className="space-y-3"
                                        >
                                            <div>
                                                <label className="mb-1 block text-xs font-medium text-neutral-300">
                                                    Judul *
                                                </label>
                                                <input
                                                    name="title"
                                                    type="text"
                                                    defaultValue={editingMedia?.title ?? ''}
                                                    placeholder="Contoh: Frieren Beyond Journey"
                                                    className="w-full rounded-md border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white focus:border-red-500 focus:outline-none"
                                                />
                                                {studioFieldErrors.title && (
                                                    <p className="mt-1 text-xs text-red-400">
                                                        {studioFieldErrors.title[0]}
                                                    </p>
                                                )}
                                            </div>

                                            <div className="grid grid-cols-2 gap-3">
                                                <div>
                                                    <label className="mb-1 block text-xs font-medium text-neutral-300">
                                                        Tipe *
                                                    </label>
                                                    <select
                                                        name="type"
                                                        defaultValue={editingMedia?.type ?? 'anime'}
                                                        className="w-full rounded-md border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white focus:border-red-500 focus:outline-none"
                                                    >
                                                        <option value="anime">Anime</option>
                                                        <option value="manga">Manga</option>
                                                        <option value="lightnovel">Light Novel</option>
                                                        <option value="drama">Drama</option>
                                                    </select>
                                                    {studioFieldErrors.type && (
                                                        <p className="mt-1 text-xs text-red-400">
                                                            {studioFieldErrors.type[0]}
                                                        </p>
                                                    )}
                                                </div>

                                                <div>
                                                    <label className="mb-1 block text-xs font-medium text-neutral-300">
                                                        Status
                                                    </label>
                                                    <select
                                                        name="status"
                                                        defaultValue={editingMedia?.status ?? 'ongoing'}
                                                        className="w-full rounded-md border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white focus:border-red-500 focus:outline-none"
                                                    >
                                                        <option value="ongoing">Ongoing</option>
                                                        <option value="completed">Completed</option>
                                                        <option value="upcoming">Upcoming</option>
                                                    </select>
                                                </div>
                                            </div>

                                            <div className="grid grid-cols-2 gap-3">
                                                <div>
                                                    <label className="mb-1 block text-xs font-medium text-neutral-300">
                                                        Tahun Rilis
                                                    </label>
                                                    <input
                                                        name="release_year"
                                                        type="number"
                                                        defaultValue={editingMedia?.release_year ?? 2026}
                                                        className="w-full rounded-md border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white focus:border-red-500 focus:outline-none"
                                                    />
                                                </div>

                                                <div>
                                                    <label className="mb-1 block text-xs font-medium text-neutral-300">
                                                        Rating (0-10)
                                                    </label>
                                                    <input
                                                        name="rating_score"
                                                        type="number"
                                                        step="0.1"
                                                        defaultValue={editingMedia?.rating_score ?? 8.5}
                                                        className="w-full rounded-md border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white focus:border-red-500 focus:outline-none"
                                                    />
                                                </div>
                                            </div>

                                            {genres.length > 0 && (
                                                <div>
                                                    <label className="mb-1 block text-xs font-medium text-neutral-300">
                                                        Genre (opsional)
                                                    </label>
                                                    <select
                                                        name="genre_ids[]"
                                                        multiple
                                                        defaultValue={
                                                            editingMedia?.genres?.map((g) => String(g.id)) ?? []
                                                        }
                                                        className="h-24 w-full rounded-md border border-neutral-700 bg-neutral-950 px-2 py-1 text-xs text-white focus:border-red-500 focus:outline-none"
                                                    >
                                                        {genres.map((g) => (
                                                            <option key={g.id} value={g.id}>
                                                                {g.name}
                                                            </option>
                                                        ))}
                                                    </select>
                                                </div>
                                            )}

                                            <div>
                                                <label className="mb-1 block text-xs font-medium text-neutral-300">
                                                    Sinopsis
                                                </label>
                                                <textarea
                                                    name="synopsis"
                                                    rows={3}
                                                    defaultValue={editingMedia?.synopsis ?? ''}
                                                    className="w-full rounded-md border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white focus:border-red-500 focus:outline-none"
                                                />
                                            </div>

                                            <div>
                                                <label className="mb-1 block text-xs font-medium text-neutral-300">
                                                    Cover Image (JPG/PNG/WEBP, maks 2MB)
                                                </label>
                                                <input
                                                    name="cover_image"
                                                    type="file"
                                                    accept="image/jpeg,image/png,image/webp"
                                                    className="block w-full text-xs text-neutral-300 file:mr-3 file:rounded file:border-0 file:bg-neutral-800 file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-white hover:file:bg-neutral-700"
                                                />
                                                {studioFieldErrors.cover_image && (
                                                    <p className="mt-1 text-xs text-red-400">
                                                        {studioFieldErrors.cover_image[0]}
                                                    </p>
                                                )}
                                            </div>

                                            <div>
                                                <label className="mb-1 block text-xs font-medium text-neutral-300">
                                                    Banner Image (JPG/PNG/WEBP, maks 4MB)
                                                </label>
                                                <input
                                                    name="banner_image"
                                                    type="file"
                                                    accept="image/jpeg,image/png,image/webp"
                                                    className="block w-full text-xs text-neutral-300 file:mr-3 file:rounded file:border-0 file:bg-neutral-800 file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-white hover:file:bg-neutral-700"
                                                />
                                                {studioFieldErrors.banner_image && (
                                                    <p className="mt-1 text-xs text-red-400">
                                                        {studioFieldErrors.banner_image[0]}
                                                    </p>
                                                )}
                                            </div>

                                            <label className="flex items-center gap-2 text-xs text-neutral-300">
                                                <input
                                                    name="is_published"
                                                    type="checkbox"
                                                    defaultChecked={editingMedia ? editingMedia.is_published : true}
                                                    className="rounded border-neutral-700 bg-neutral-950"
                                                />
                                                Publikasikan langsung ke Katalog Utama
                                            </label>

                                            <button
                                                type="submit"
                                                disabled={studioSubmitting}
                                                className="w-full rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-500 disabled:opacity-50"
                                            >
                                                {studioSubmitting
                                                    ? 'Mengirim ke API...'
                                                    : editingMedia
                                                      ? 'Simpan Perubahan (PATCH)'
                                                      : 'Tambah Konten (POST)'}
                                            </button>
                                        </form>
                                    </div>
                                </div>

                                {/* Daftar Konten Creator Studio */}
                                <div className="lg:col-span-7">
                                    <div className="rounded-lg border border-neutral-800 bg-neutral-900 p-5">
                                        <div className="mb-4 flex items-center justify-between">
                                            <div>
                                                <h2 className="text-lg font-semibold text-white">
                                                    Konten Studio ({user?.role === 'admin' ? 'Semua' : 'Milik Saya'})
                                                </h2>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={loadStudioMedia}
                                                className="rounded border border-neutral-700 px-2.5 py-1 text-xs text-neutral-300 hover:bg-neutral-800"
                                            >
                                                Refresh
                                            </button>
                                        </div>

                                        {/* Unified Search & Aura-Based Discovery (Creator Studio) */}
                                        <div className="mb-4 space-y-2.5 rounded-lg border border-neutral-800 bg-neutral-950 p-3">
                                            <input
                                                type="text"
                                                value={studioSearch}
                                                onChange={(e) => setStudioSearch(e.target.value)}
                                                placeholder="Unified Search: cari judul konten studio..."
                                                className="w-full rounded-md border border-neutral-800 bg-neutral-900 px-3 py-1.5 text-xs text-white placeholder-neutral-500 focus:border-red-500 focus:outline-none"
                                            />
                                            <div className="flex flex-wrap items-center justify-between gap-2">
                                                <div className="flex flex-wrap items-center gap-1.5">
                                                    <span className="text-xs text-neutral-400">Aura:</span>
                                                    {AURA_OPTIONS.map((aura) => (
                                                        <button
                                                            key={aura.key}
                                                            type="button"
                                                            title={aura.description}
                                                            onClick={() =>
                                                                setStudioAura((prev) =>
                                                                    prev === aura.key ? null : aura.key,
                                                                )
                                                            }
                                                            className={`rounded-md px-2 py-1 text-[11px] font-medium transition ${
                                                                studioAura === aura.key
                                                                    ? 'bg-red-600 text-white'
                                                                    : 'border border-neutral-800 bg-neutral-900 text-neutral-300 hover:border-neutral-700 hover:text-white'
                                                            }`}
                                                        >
                                                            {aura.label}
                                                        </button>
                                                    ))}
                                                </div>
                                                <span className="text-[11px] text-neutral-400">
                                                    {filteredStudio.length} konten
                                                </span>
                                            </div>
                                        </div>

                                        {studioLoading ? (
                                            <p className="py-8 text-center text-sm text-neutral-400">
                                                Memuat konten Creator Studio...
                                            </p>
                                        ) : studioError ? (
                                            <p className="rounded border border-red-800 bg-red-950/40 p-3 text-sm text-red-200">
                                                {studioError}
                                            </p>
                                        ) : filteredStudio.length === 0 ? (
                                            <p className="py-8 text-center text-sm text-neutral-400">
                                                {studioMedia.length === 0
                                                    ? 'Belum ada konten. Buat konten pertamamu di formulir sebelah kiri.'
                                                    : 'Tidak ada konten studio yang cocok dengan pencarian/Aura.'}
                                            </p>
                                        ) : (
                                            <div className="space-y-3">
                                                {filteredStudio.map((item) => (
                                                    <div
                                                        key={item.id}
                                                        className="flex items-center justify-between gap-3 rounded-lg border border-neutral-800 bg-neutral-950 p-3"
                                                    >
                                                        <div className="flex items-center gap-3">
                                                            <div className="h-16 w-12 shrink-0 overflow-hidden rounded bg-neutral-800">
                                                                {item.cover_url || item.cover_image ? (
                                                                    <img
                                                                        src={item.cover_url || item.cover_image || ''}
                                                                        alt={item.title}
                                                                        className="h-full w-full object-cover"
                                                                    />
                                                                ) : (
                                                                    <div className="flex h-full items-center justify-center text-[10px] text-neutral-500">
                                                                        No Img
                                                                    </div>
                                                                )}
                                                            </div>
                                                            <div>
                                                                <h3 className="font-medium text-white">
                                                                    {item.title}
                                                                </h3>
                                                                <p className="text-xs text-neutral-400">
                                                                    {item.type} • {item.status} •{' '}
                                                                    {item.is_published ? 'Published' : 'Draft'}
                                                                </p>
                                                            </div>
                                                        </div>

                                                        <div className="flex items-center gap-2">
                                                            <button
                                                                type="button"
                                                                onClick={() => {
                                                                    setEditingMedia(item);
                                                                    setStudioFieldErrors({});
                                                                    setStudioFormError(null);
                                                                }}
                                                                className="rounded border border-neutral-700 px-2.5 py-1 text-xs text-neutral-200 hover:bg-neutral-800"
                                                            >
                                                                Edit
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={() => handleDeleteStudioMedia(item.id)}
                                                                className="rounded border border-red-800/70 px-2.5 py-1 text-xs text-red-300 hover:bg-red-950"
                                                            >
                                                                Hapus
                                                            </button>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        )}
                    </section>
                )}

                {/* ==================== TAB: LOGIN ==================== */}
                {tab === 'login' && (
                    <section className="mx-auto max-w-md rounded-lg border border-neutral-800 bg-neutral-900 p-6">
                        <h1 className="text-xl font-bold text-white">Login FlipPlay (JWT)</h1>
                        <p className="mt-1 text-xs text-neutral-400">
                            Token akan disimpan di <code>localStorage</code> dan dikirim pada setiap request protected.
                        </p>

                        {authError && (
                            <div className="mt-4 rounded-md border border-red-800 bg-red-950/50 px-3 py-2 text-xs text-red-200">
                                {authError}
                            </div>
                        )}

                        <form onSubmit={handleLogin} className="mt-4 space-y-3">
                            <div>
                                <label className="mb-1 block text-xs font-medium text-neutral-300">
                                    Email atau Username
                                </label>
                                <input
                                    name="login"
                                    type="text"
                                    required
                                    placeholder="creator@flipplay.id"
                                    className="w-full rounded-md border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white focus:border-red-500 focus:outline-none"
                                />
                                {authFieldErrors.login && (
                                    <p className="mt-1 text-xs text-red-400">{authFieldErrors.login[0]}</p>
                                )}
                            </div>

                            <div>
                                <label className="mb-1 block text-xs font-medium text-neutral-300">
                                    Password
                                </label>
                                <input
                                    name="password"
                                    type="password"
                                    required
                                    placeholder="password123"
                                    className="w-full rounded-md border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white focus:border-red-500 focus:outline-none"
                                />
                                {authFieldErrors.password && (
                                    <p className="mt-1 text-xs text-red-400">{authFieldErrors.password[0]}</p>
                                )}
                            </div>

                            <button
                                type="submit"
                                disabled={authLoading}
                                className="w-full rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-500 disabled:opacity-50"
                            >
                                {authLoading ? 'Memverifikasi...' : 'Masuk'}
                            </button>
                        </form>
                    </section>
                )}

                {/* ==================== TAB: REGISTER ==================== */}
                {tab === 'register' && (
                    <section className="mx-auto max-w-md rounded-lg border border-neutral-800 bg-neutral-900 p-6">
                        <h1 className="text-xl font-bold text-white">Daftar Akun Baru</h1>
                        <p className="mt-1 text-xs text-neutral-400">
                            Akun baru otomatis mendapat role <code>user</code>.
                        </p>

                        {authError && (
                            <div className="mt-4 rounded-md border border-red-800 bg-red-950/50 px-3 py-2 text-xs text-red-200">
                                {authError}
                            </div>
                        )}

                        <form onSubmit={handleRegister} className="mt-4 space-y-3">
                            <div>
                                <label className="mb-1 block text-xs font-medium text-neutral-300">
                                    Username
                                </label>
                                <input
                                    name="username"
                                    type="text"
                                    required
                                    className="w-full rounded-md border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white focus:border-red-500 focus:outline-none"
                                />
                                {authFieldErrors.username && (
                                    <p className="mt-1 text-xs text-red-400">{authFieldErrors.username[0]}</p>
                                )}
                            </div>

                            <div>
                                <label className="mb-1 block text-xs font-medium text-neutral-300">
                                    Email
                                </label>
                                <input
                                    name="email"
                                    type="email"
                                    required
                                    className="w-full rounded-md border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white focus:border-red-500 focus:outline-none"
                                />
                                {authFieldErrors.email && (
                                    <p className="mt-1 text-xs text-red-400">{authFieldErrors.email[0]}</p>
                                )}
                            </div>

                            <div>
                                <label className="mb-1 block text-xs font-medium text-neutral-300">
                                    Password (min. 8 karakter)
                                </label>
                                <input
                                    name="password"
                                    type="password"
                                    required
                                    className="w-full rounded-md border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white focus:border-red-500 focus:outline-none"
                                />
                                {authFieldErrors.password && (
                                    <p className="mt-1 text-xs text-red-400">{authFieldErrors.password[0]}</p>
                                )}
                            </div>

                            <div>
                                <label className="mb-1 block text-xs font-medium text-neutral-300">
                                    Konfirmasi Password
                                </label>
                                <input
                                    name="password_confirmation"
                                    type="password"
                                    required
                                    className="w-full rounded-md border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white focus:border-red-500 focus:outline-none"
                                />
                            </div>

                            <button
                                type="submit"
                                disabled={authLoading}
                                className="w-full rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-500 disabled:opacity-50"
                            >
                                {authLoading ? 'Mendaftarkan...' : 'Daftar Sekarang'}
                            </button>
                        </form>
                    </section>
                )}

                {/* ==================== TAB: RIWAYAT KUNJUNGAN ==================== */}
                {tab === 'history' && (
                    <section>
                        <div className="mb-6 flex items-center justify-between">
                            <div>
                                <h1 className="text-2xl font-bold text-white">Riwayat Kunjungan</h1>
                                <p className="text-sm text-neutral-400">
                                    Otomatis tercatat saat membuka detail media (diurutkan dari kunjungan terbaru).
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={loadHistory}
                                className="rounded border border-neutral-700 px-3 py-1.5 text-xs text-neutral-300 hover:bg-neutral-800"
                            >
                                Refresh
                            </button>
                        </div>

                        {!user ? (
                            <div className="rounded-lg border border-neutral-800 bg-neutral-900 p-6 text-sm text-neutral-300">
                                Silakan login terlebih dahulu untuk melihat riwayat kunjungan Anda.
                            </div>
                        ) : historyLoading ? (
                            <div className="rounded-lg border border-neutral-800 bg-neutral-900/50 p-8 text-center text-sm text-neutral-400">
                                Memuat riwayat kunjungan...
                            </div>
                        ) : historyError ? (
                            <div className="rounded-lg border border-red-800 bg-red-950/40 p-4 text-sm text-red-200">
                                {historyError}
                            </div>
                        ) : histories.length === 0 ? (
                            <div className="rounded-lg border border-neutral-800 bg-neutral-900/50 p-8 text-center text-sm text-neutral-400">
                                Belum ada riwayat kunjungan. Klik salah satu media di Katalog untuk melihat detailnya.
                            </div>
                        ) : (
                            <div className="space-y-3">
                                {histories.map((entry) => {
                                    const m = entry.media;
                                    if (!m) return null;
                                    return (
                                        <div
                                            key={entry.id}
                                            className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-neutral-800 bg-neutral-900 p-3"
                                        >
                                            <button
                                                type="button"
                                                onClick={() => openMediaDetail(m.id)}
                                                className="flex items-center gap-3 text-left"
                                            >
                                                <div className="h-16 w-12 shrink-0 overflow-hidden rounded bg-neutral-800">
                                                    {m.cover_url || m.cover_image ? (
                                                        <img
                                                            src={m.cover_url || m.cover_image || ''}
                                                            alt={m.title}
                                                            className="h-full w-full object-cover"
                                                        />
                                                    ) : (
                                                        <div className="flex h-full items-center justify-center text-[10px] text-neutral-500">
                                                            No Img
                                                        </div>
                                                    )}
                                                </div>
                                                <div>
                                                    <h2 className="font-semibold text-white hover:text-red-400">
                                                        {m.title}
                                                    </h2>
                                                    <p className="text-xs text-neutral-400">
                                                        {m.type} • {m.status}
                                                    </p>
                                                    <p className="mt-1 text-xs text-emerald-400">
                                                        Terakhir dikunjungi: {entry.visited_at_formatted}
                                                    </p>
                                                </div>
                                            </button>

                                            <button
                                                type="button"
                                                onClick={() => handleRemoveHistory(m.id)}
                                                className="rounded-md border border-red-800/70 bg-red-950/40 px-3 py-1.5 text-xs font-medium text-red-300 hover:bg-red-900/40"
                                            >
                                                Hapus
                                            </button>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </section>
                )}
            </main>

            {/* ==================== MODAL DETAIL MEDIA (AUTO VISIT) ==================== */}
            {(detailLoading || detailError || detailMedia) && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
                    <div className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-neutral-800 bg-neutral-900 p-6 shadow-2xl">
                        <button
                            type="button"
                            onClick={() => {
                                setDetailMedia(null);
                                setDetailError(null);
                            }}
                            className="absolute top-4 right-4 rounded-md border border-neutral-700 px-2.5 py-1 text-xs text-neutral-300 hover:bg-neutral-800"
                        >
                            Tutup
                        </button>

                        {detailLoading && (
                            <p className="py-12 text-center text-sm text-neutral-400">
                                Memuat detail media...
                            </p>
                        )}

                        {detailError && (
                            <p className="rounded border border-red-800 bg-red-950/50 p-4 text-sm text-red-200">
                                {detailError}
                            </p>
                        )}

                        {detailMedia && (
                            <div className="flex flex-col gap-5 sm:flex-row">
                                <div className="w-40 shrink-0 overflow-hidden rounded-lg bg-neutral-800">
                                    {detailMedia.cover_url || detailMedia.cover_image ? (
                                        <img
                                            src={detailMedia.cover_url || detailMedia.cover_image || ''}
                                            alt={detailMedia.title}
                                            className="h-full w-full object-cover"
                                        />
                                    ) : (
                                        <div className="flex aspect-[3/4] items-center justify-center text-xs text-neutral-500">
                                            Tidak ada cover
                                        </div>
                                    )}
                                </div>

                                <div className="flex-1">
                                    <span className="rounded bg-red-600/20 px-2 py-0.5 text-[11px] font-semibold uppercase text-red-400">
                                        {detailMedia.type}
                                    </span>
                                    <h2 className="mt-2 text-xl font-bold text-white">
                                        {detailMedia.title}
                                    </h2>
                                    <p className="mt-1 text-xs text-neutral-400">
                                        {detailMedia.status}
                                        {detailMedia.release_year ? ` • ${detailMedia.release_year}` : ''}
                                        {detailMedia.rating_score ? ` • ★ ${detailMedia.rating_score}` : ''}
                                    </p>

                                    {detailMedia.genres && detailMedia.genres.length > 0 && (
                                        <div className="mt-3 flex flex-wrap gap-1.5">
                                            {detailMedia.genres.map((g) => (
                                                <span
                                                    key={g.id}
                                                    className="rounded border border-neutral-700 bg-neutral-800 px-2 py-0.5 text-[11px] text-neutral-300"
                                                >
                                                    {g.name}
                                                </span>
                                            ))}
                                        </div>
                                    )}

                                    <p className="mt-4 text-sm leading-relaxed text-neutral-300">
                                        {detailMedia.synopsis || 'Belum ada sinopsis untuk media ini.'}
                                    </p>

                                    {user && (
                                        <p className="mt-4 text-xs text-emerald-400">
                                            ✓ Kunjungan ke media ini otomatis tercatat di Riwayat Kunjungan.
                                        </p>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
