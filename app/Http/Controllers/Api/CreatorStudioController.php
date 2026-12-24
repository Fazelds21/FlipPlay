<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\StoreCreatorMediaRequest;
use App\Http\Requests\Api\UpdateCreatorMediaRequest;
use App\Http\Resources\MediaResource;
use App\Models\Media;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class CreatorStudioController extends Controller
{
    /**
     * GET /api/creator/studio/media
     *
     * Daftar konten milik creator yang login.
     * Admin melihat seluruh konten (super-role).
     */
    public function index(Request $request): AnonymousResourceCollection
    {
        /** @var User $user */
        $user = $request->user('api');

        $query = Media::query()->with(['genres', 'owner']);

        if (! $user->isAdmin()) {
            $query->ownedBy($user);
        }

        if ($search = $request->input('search')) {
            $query->where(function ($q) use ($search) {
                $q->where('title', 'like', "%{$search}%")
                    ->orWhere('original_title', 'like', "%{$search}%");
            });
        }

        if ($type = $request->input('type')) {
            $query->where('type', $type);
        }

        if ($status = $request->input('status')) {
            $query->where('status', $status);
        }

        $perPage = (int) $request->input('per_page', 12);

        return MediaResource::collection(
            $query->orderByDesc('id')->paginate($perPage)
        );
    }

    /**
     * POST /api/creator/studio/media
     *
     * Buat konten baru + upload cover/banner (opsional, multipart/form-data).
     */
    public function store(StoreCreatorMediaRequest $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user('api');
        $validated = $request->validated();

        $genreIds = $validated['genre_ids'] ?? [];
        unset($validated['genre_ids']);

        // Simpan file gambar & ganti nilai kolom dengan path relatif disk publik
        foreach (Media::IMAGE_FIELDS as $field) {
            if ($request->hasFile($field)) {
                $stored = $request->file($field)->store('media', 'public');
                if ($stored !== false) {
                    $validated[$field] = $stored;
                }
            } else {
                unset($validated[$field]);
            }
        }

        $validated['slug'] = $this->uniqueSlug($validated['title']);
        $validated['created_by'] = $user->id;

        $media = DB::transaction(function () use ($validated, $genreIds) {
            $media = Media::create($validated);
            if (! empty($genreIds)) {
                $media->genres()->sync($genreIds);
            }

            return $media;
        });

        $media->load(['genres', 'owner']);

        return (new MediaResource($media))
            ->response()
            ->setStatusCode(201);
    }

    /**
     * GET /api/creator/studio/media/{id}
     */
    public function show(Request $request, int $id): MediaResource|JsonResponse
    {
        $media = Media::with(['genres', 'owner'])->find($id);

        if (! $media) {
            return $this->notFound();
        }

        if (! $this->canManage($request->user('api'), $media)) {
            return $this->forbidden();
        }

        return new MediaResource($media);
    }

    /**
     * PUT/PATCH /api/creator/studio/media/{id}
     */
    public function update(UpdateCreatorMediaRequest $request, int $id): MediaResource|JsonResponse
    {
        $media = Media::find($id);

        if (! $media) {
            return $this->notFound();
        }

        if (! $this->canManage($request->user('api'), $media)) {
            return $this->forbidden();
        }

        $validated = $request->validated();

        $genreIds = $validated['genre_ids'] ?? null;
        unset($validated['genre_ids']);

        // Ganti file gambar bila ada upload baru (hapus file lama)
        foreach (Media::IMAGE_FIELDS as $field) {
            if ($request->hasFile($field)) {
                $this->deleteAsset($media->{$field});
                $stored = $request->file($field)->store('media', 'public');
                if ($stored !== false) {
                    $validated[$field] = $stored;
                }
            } else {
                unset($validated[$field]);
            }
        }

        if (isset($validated['title']) && $validated['title'] !== $media->title) {
            $validated['slug'] = $this->uniqueSlug($validated['title'], $media->id);
        }

        DB::transaction(function () use ($media, $validated, $genreIds) {
            $media->update($validated);
            if (is_array($genreIds)) {
                $media->genres()->sync($genreIds);
            }
        });

        $media->load(['genres', 'owner']);

        return new MediaResource($media);
    }

    /**
     * DELETE /api/creator/studio/media/{id}
     * Menghapus konten beserta aset gambar terkait.
     */
    public function destroy(Request $request, int $id): JsonResponse
    {
        $media = Media::find($id);

        if (! $media) {
            return $this->notFound();
        }

        if (! $this->canManage($request->user('api'), $media)) {
            return $this->forbidden();
        }

        foreach (Media::IMAGE_FIELDS as $field) {
            $this->deleteAsset($media->{$field});
        }

        $media->delete();

        return response()->json([
            'success' => true,
            'message' => 'Konten berhasil dihapus dari Creator Studio.',
        ], 200);
    }

    /*
    |--------------------------------------------------------------------------
    | Helpers
    |--------------------------------------------------------------------------
    */

    /**
     * Admin boleh mengelola semua konten; creator hanya konten miliknya.
     */
    protected function canManage(?User $user, Media $media): bool
    {
        if (! $user) {
            return false;
        }

        return $user->isAdmin() || $media->created_by === $user->id;
    }

    protected function uniqueSlug(string $title, ?int $ignoreId = null): string
    {
        $base = Str::slug($title) ?: 'media';
        $slug = $base;
        $counter = 1;

        while (
            Media::where('slug', $slug)
                ->when($ignoreId, fn ($q) => $q->where('id', '!=', $ignoreId))
                ->exists()
        ) {
            $slug = "{$base}-{$counter}";
            $counter++;
        }

        return $slug;
    }

    protected function deleteAsset(?string $value): void
    {
        if (Media::isUploadedAsset($value)) {
            Storage::disk('public')->delete($value);
        }
    }

    protected function notFound(): JsonResponse
    {
        return response()->json([
            'success' => false,
            'message' => 'Konten tidak ditemukan.',
        ], 404);
    }

    protected function forbidden(): JsonResponse
    {
        return response()->json([
            'success' => false,
            'message' => 'Forbidden. Kamu hanya dapat mengelola konten milikmu sendiri.',
        ], 403);
    }
}
