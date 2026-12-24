<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\AddMediaToCollectionRequest;
use App\Http\Resources\MediaResource;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class UserCollectionController extends Controller
{
    /**
     * Menampilkan daftar koleksi media milik pengguna tertentu.
     * Pengguna hanya boleh mengakses koleksinya sendiri; admin boleh semua.
     */
    public function index(Request $request, int $userId): AnonymousResourceCollection|JsonResponse
    {
        if ($denied = $this->guardOwnership($request, $userId)) {
            return $denied;
        }

        $user = User::findOrFail($userId);

        $perPage = (int) $request->input('per_page', 12);
        $collection = $user->mediaCollection()
            ->with('genres')
            ->orderByPivot('created_at', 'desc')
            ->paginate($perPage);

        return MediaResource::collection($collection);
    }

    /**
     * Menambahkan media ke dalam koleksi pengguna (Custom Action).
     */
    public function store(AddMediaToCollectionRequest $request, int $userId): JsonResponse
    {
        if ($denied = $this->guardOwnership($request, $userId)) {
            return $denied;
        }

        $user = User::findOrFail($userId);
        $mediaId = (int) $request->input('media_id');

        // Validasi skenario gagal: tidak boleh menambahkan media yang sama dua kali
        if ($user->mediaCollection()->where('media_id', $mediaId)->exists()) {
            return response()->json([
                'message' => 'Gagal menambahkan media ke koleksi.',
                'errors' => [
                    'media_id' => ['Media ini sudah ada di dalam koleksi Anda.'],
                ],
            ], 422);
        }

        $user->mediaCollection()->attach($mediaId, [
            'status' => $request->input('status', 'watching'),
            'current_progress' => (int) $request->input('current_progress', 0),
            'is_favorite' => (bool) $request->input('is_favorite', true),
        ]);

        return response()->json([
            'message' => 'Media berhasil ditambahkan ke koleksi pengguna.',
            'data' => [
                'user_id' => $user->id,
                'media_id' => $mediaId,
                'status' => $request->input('status', 'watching'),
                'current_progress' => (int) $request->input('current_progress', 0),
            ],
        ], 201);
    }

    /**
     * Menghapus media dari koleksi pengguna.
     */
    public function destroy(Request $request, int $userId, int $mediaId): JsonResponse
    {
        if ($denied = $this->guardOwnership($request, $userId)) {
            return $denied;
        }

        $user = User::findOrFail($userId);

        if (! $user->mediaCollection()->where('media_id', $mediaId)->exists()) {
            return response()->json([
                'message' => 'Media tidak ditemukan di dalam koleksi pengguna ini.',
            ], 404);
        }

        $user->mediaCollection()->detach($mediaId);

        return response()->json([
            'message' => 'Media berhasil dihapus dari koleksi pengguna.',
        ], 200);
    }

    /**
     * Pastikan pengguna hanya mengakses koleksinya sendiri (admin: semua).
     */
    protected function guardOwnership(Request $request, int $userId): ?JsonResponse
    {
        $authUser = $request->user('api');

        if (! $authUser) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthenticated. Token JWT tidak valid atau tidak ditemukan.',
            ], 401);
        }

        if (! $authUser->isAdmin() && $authUser->id !== $userId) {
            return response()->json([
                'success' => false,
                'message' => 'Forbidden. Kamu hanya dapat mengakses koleksi milikmu sendiri.',
            ], 403);
        }

        return null;
    }
}
