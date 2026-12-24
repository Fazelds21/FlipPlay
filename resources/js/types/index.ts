export interface User {
    id: number;
    username: string;
    email: string;
    avatar_url?: string;
    role: 'user' | 'admin';
    created_at?: string;
}

export interface Genre {
    id: number;
    name: string;
    slug: string;
}

export interface MediaRelation {
    id: number;
    source_media_id: number;
    target_media_id: number;
    relation_type: 'source_material' | 'adaptation' | 'sequel' | 'prequel' | 'side_story';
    continue_at_chapter?: string | null;
    note?: string | null;
    target_media?: Media;
}

export interface Review {
    id: number;
    user_id: number;
    media_id: number;
    rating: number;
    comment: string;
    created_at?: string;
    user?: User;
}

export interface UserFavorite {
    id: number;
    user_id: number;
    media_id: number;
    status: 'watching' | 'reading' | 'completed' | 'plan_to_read' | 'dropped';
    current_progress: number;
    is_favorite: boolean;
    updated_at?: string;
    media?: Media;
}

export interface Media {
    id: number;
    external_id?: string | null;
    title: string;
    original_title?: string | null;
    slug: string;
    type: 'anime' | 'drama' | 'manga' | 'lightnovel';
    status: 'ongoing' | 'completed' | 'upcoming';
    synopsis?: string | null;
    cover_image?: string | null;
    banner_image?: string | null;
    episodes?: number | null;
    chapters?: number | null;
    volumes?: number | null;
    rating_score: number;
    release_year?: number | null;
    genres?: Genre[];
    reviews?: Review[];
    relations?: MediaRelation[];
}

export interface PaginationLink {
    url: string | null;
    label: string;
    active: boolean;
}

export interface PaginatedData<T> {
    data: T[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    prev_page_url: string | null;
    next_page_url: string | null;
    links: PaginationLink[];
}

export interface SharedProps {
    auth: {
        user: User | null;
    };
    flash: {
        success?: string | null;
        error?: string | null;
    };
    appName?: string;
    [key: string]: unknown;
}
