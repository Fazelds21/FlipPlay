<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\MediaResource;
use App\Models\Media;
use App\Models\VisitHistory;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

/**
 * Endpoint PUBLIK untuk katalog media (read-only).
 *
 * Operasi tulis (create/update/delete) dipindahkan ke Creator Studio
 * dan hanya dapat diakses role creator/admin.
 */
class MediaController extends Controller
{
    /**
     * GET /api/media
     * Daftar media publik dengan search, filter, sorting, dan paginasi.
     */
    public function index(Request $request): AnonymousResourceCollection
    {
        $query = Media::query()
            ->with(['genres'])
            ->where('is_published', true);

        // Filter search berdasarkan judul atau original title
        if ($search = $request->input('search')) {
            $query->where(function ($q) use ($search) {
                $q->where('title', 'like', "%{$search}%")
                    ->orWhere('original_title', 'like', "%{$search}%");
            });
        }

        // Filter berdasarkan jenis media (anime, manga, lightnovel, drama)
        if ($type = $request->input('type')) {
            $query->where('type', $type);
        }

        // Filter berdasarkan status
        if ($status = $request->input('status')) {
            $query->where('status', $status);
        }

        // Filter berdasarkan genre slug atau ID
        if ($genre = $request->input('genre')) {
            $query->whereHas('genres', function ($q) use ($genre) {
                if (is_numeric($genre)) {
                    $q->where('genres.id', $genre);
                } else {
                    $q->where('genres.slug', $genre);
                }
            });
        }

        // Sorting
        $sort = $request->input('sort', 'newest');
        match ($sort) {
            'rating' => $query->orderByDesc('rating_score'),
            'oldest' => $query->orderBy('release_year', 'asc'),
            'title' => $query->orderBy('title', 'asc'),
            default => $query->orderByDesc('id'),
        };

        $perPage = (int) $request->input('per_page', 12);
        $media = $query->paginate($perPage);

        return MediaResource::collection($media);
    }

    /**
     * GET /api/media/{id}
     * Detail media publik beserta genre dan kolektor.
     * Bila pengguna terautentikasi (JWT), kunjungan otomatis dicatat.
     */
    public function show(Request $request, int $id): MediaResource
    {
        $media = Media::with(['genres', 'favoritedByUsers', 'owner'])
            ->where('is_published', true)
            ->findOrFail($id);

        if ($authUser = $request->user('api')) {
            VisitHistory::recordVisit((int) $authUser->id, (int) $media->id);
        }

        return new MediaResource($media);
    }

    /**
     * GET /api/meta/types
     * Daftar tipe media yang tersedia beserta jumlahnya (untuk tab katalog).
     */
    public function types(): JsonResponse
    {
        $counts = Media::query()
            ->where('is_published', true)
            ->selectRaw('type, count(*) as total')
            ->groupBy('type')
            ->pluck('total', 'type');

        return response()->json([
            'success' => true,
            'data' => [
                ['key' => 'all', 'label' => 'Semua Media', 'total' => (int) $counts->sum()],
                ['key' => 'anime', 'label' => 'Anime', 'total' => (int) ($counts['anime'] ?? 0)],
                ['key' => 'manga', 'label' => 'Manga', 'total' => (int) ($counts['manga'] ?? 0)],
                ['key' => 'lightnovel', 'label' => 'Light Novel', 'total' => (int) ($counts['lightnovel'] ?? 0)],
                ['key' => 'drama', 'label' => 'Drama', 'total' => (int) ($counts['drama'] ?? 0)],
            ],
        ]);
    }
}
