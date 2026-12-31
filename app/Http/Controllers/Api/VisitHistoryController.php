<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\VisitHistoryResource;
use App\Models\User;
use App\Models\VisitHistory;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class VisitHistoryController extends Controller
{
    /**
     * GET /api/visit-history
     *
     * Menampilkan daftar riwayat kunjungan milik pengguna yang sedang terautentikasi,
     * diurutkan dari kunjungan terbaru ke terlama tanpa duplikasi media.
     */
    public function index(Request $request): AnonymousResourceCollection
    {
        /** @var User $user */
        $user = $request->user('api');
        $perPage = (int) $request->input('per_page', 12);

        $histories = VisitHistory::query()
            ->where('user_id', $user->id)
            ->with(['media.genres'])
            ->orderByDesc('visited_at')
            ->orderByDesc('id')
            ->paginate($perPage);

        return VisitHistoryResource::collection($histories);
    }

    /**
     * DELETE /api/visit-history/{mediaId}
     *
     * Menghapus media tertentu dari daftar riwayat kunjungan milik pengguna yang login.
     */
    public function destroy(Request $request, int $mediaId): JsonResponse
    {
        /** @var User $user */
        $user = $request->user('api');

        $deleted = VisitHistory::query()
            ->where('user_id', $user->id)
            ->where('media_id', $mediaId)
            ->delete();

        if ($deleted === 0) {
            return response()->json([
                'success' => false,
                'message' => 'Media tidak ditemukan di dalam riwayat kunjungan Anda.',
            ], 404);
        }

        return response()->json([
            'success' => true,
            'message' => 'Media berhasil dihapus dari riwayat kunjungan.',
        ], 200);
    }
}
