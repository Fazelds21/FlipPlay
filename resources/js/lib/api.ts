/**
 * Konfigurasi terpusat untuk komunikasi dengan FlipPlay REST API.
 * Base URL dibaca dari environment variable Vite (VITE_API_BASE_URL).
 */
export const API_BASE_URL: string =
    (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/+$/, '') ||
    '/api';

const TOKEN_STORAGE_KEY = 'flipplay_jwt_token';
const USER_STORAGE_KEY = 'flipplay_auth_user';

export interface ApiUser {
    id: number;
    username: string;
    email: string;
    avatar_url: string;
    bio?: string | null;
    role: 'user' | 'creator' | 'admin';
    is_creator_verified?: boolean;
    created_media_count?: number;
}

export interface ApiGenre {
    id: number;
    name: string;
    slug: string;
}

export interface ApiMedia {
    id: number;
    title: string;
    original_title?: string | null;
    slug: string;
    type: 'anime' | 'manga' | 'lightnovel' | 'drama';
    status: 'ongoing' | 'completed' | 'upcoming';
    is_published: boolean;
    synopsis?: string | null;
    cover_image?: string | null;
    banner_image?: string | null;
    cover_url?: string | null;
    banner_url?: string | null;
    episodes?: number | null;
    chapters?: number | null;
    volumes?: number | null;
    rating_score?: number | null;
    release_year?: number | null;
    genres?: ApiGenre[];
    owner?: {
        id: number;
        username: string;
        role: string;
    } | null;
    collection_details?: {
        status: string;
        current_progress: number;
        is_favorite: boolean;
    };
}

export interface ApiVisitHistory {
    id: number;
    media_id: number;
    visited_at: string;
    visited_at_formatted: string;
    media?: ApiMedia | null;
}

export class ApiError extends Error {
    status: number;
    errors: Record<string, string[]>;

    constructor(status: number, message: string, errors: Record<string, string[]> = {}) {
        super(message);
        this.status = status;
        this.errors = errors;
    }
}

export function getStoredToken(): string | null {
    return localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function getStoredUser(): ApiUser | null {
    const raw = localStorage.getItem(USER_STORAGE_KEY);
    if (!raw) return null;
    try {
        return JSON.parse(raw) as ApiUser;
    } catch {
        return null;
    }
}

export function saveAuthSession(token: string, user: ApiUser): void {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
}

export function clearAuthSession(): void {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    localStorage.removeItem(USER_STORAGE_KEY);
}

function getXsrfToken(): string {
    const match = document.cookie
        .split('; ')
        .find((row) => row.startsWith('XSRF-TOKEN='));
    return match ? decodeURIComponent(match.split('=')[1]) : '';
}

/**
 * Sinkronkan session web Laravel agar sama dengan user JWT yang login di /app.
 */
export async function syncWebSessionWithJwt(token: string): Promise<void> {
    try {
        await fetch('/session/sync-jwt', {
            method: 'POST',
            credentials: 'same-origin',
            headers: {
                Accept: 'application/json',
                Authorization: `Bearer ${token}`,
                'X-XSRF-TOKEN': getXsrfToken(),
            },
        });
    } catch {
        // Non-kritis bila dipanggil dari origin terpisah
    }
}

/**
 * Logout dari session web Laravel saat user logout dari /app.
 */
export async function logoutWebSession(): Promise<void> {
    try {
        await fetch('/logout', {
            method: 'POST',
            credentials: 'same-origin',
            headers: {
                Accept: 'application/json',
                'X-XSRF-TOKEN': getXsrfToken(),
            },
        });
    } catch {
        // Abaikan bila session sudah tidak ada
    }
}

/**
 * Ambil JWT dari session web aktif bila user login lewat halaman Web Utama (/login).
 */
export async function issueJwtFromWebSession(): Promise<{ token: string; user: ApiUser } | null> {
    try {
        const res = await fetch('/session/issue-jwt', {
            method: 'POST',
            credentials: 'same-origin',
            headers: {
                Accept: 'application/json',
                'X-XSRF-TOKEN': getXsrfToken(),
            },
        });
        if (!res.ok) return null;
        const json = await res.json();
        if (json?.authorization?.access_token && json?.data) {
            return { token: json.authorization.access_token, user: json.data };
        }
        return null;
    } catch {
        return null;
    }
}

/**
 * Helper fetch terpusat: otomatis melampirkan Accept: application/json
 * dan Authorization: Bearer <token> bila tersedia di localStorage.
 */
export async function apiFetch<T>(
    path: string,
    options: RequestInit = {},
): Promise<T> {
    const token = getStoredToken();
    const isFormData = options.body instanceof FormData;

    const headers = new Headers(options.headers);
    headers.set('Accept', 'application/json');

    // Jangan set Content-Type secara manual saat mengirim FormData agar browser
    // otomatis mengisi multipart/form-data lengkap dengan boundary.
    if (!isFormData && !headers.has('Content-Type') && options.body) {
        headers.set('Content-Type', 'application/json');
    }

    if (token && !headers.has('Authorization')) {
        headers.set('Authorization', `Bearer ${token}`);
    }

    const normalizedPath = path.startsWith('/') ? path : `/${path}`;
    const response = await fetch(`${API_BASE_URL}${normalizedPath}`, {
        ...options,
        headers,
    });

    const payload = await response.json().catch(() => ({}));

    if (!response.ok) {
        if (response.status === 401) {
            clearAuthSession();
        }
        throw new ApiError(
            response.status,
            payload.message || `Request gagal dengan status ${response.status}.`,
            payload.errors || {},
        );
    }

    return payload as T;
}
