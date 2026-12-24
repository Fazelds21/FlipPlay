<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\UploadMediaImageRequest;
use App\Http\Resources\MediaResource;
use App\Models\Media;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class MediaUploadController extends Controller
{
    /**
     * POST /api/creator/studio/media/{id}/cover
     * POST /api/creator/studio/media/{id}/banner
     *
     * Upload gambar untuk media tertentu (multipart/form-data, field "file").
     */
    public function upload(UploadMediaImageRequest $request, int $id, string $field): JsonResponse|MediaResource
    {
        if (! in_array($field, Media::IMAGE_FIELDS, true)) {
            return response()->json([
                'success' => false,
                'message' => 'Jenis aset tidak dikenali.',
            ], 422);
        }

        $media = Media::find($id);

        if (! $media) {
            return response()->json(['success' => false, 'message' => 'Konten tidak ditemukan.'], 404);
        }

        /** @var User $user */
        $user = $request->user('api');

        if (! $user->isAdmin() && $media->created_by !== $user->id) {
            return response()->json([
                'success' => false,
                'message' => 'Forbidden. Kamu hanya dapat mengunggah aset untuk konten milikmu.',
            ], 403);
        }

        // Hapus file lama sebelum menimpa
        if (Media::isUploadedAsset($media->{$field})) {
            Storage::disk('public')->delete($media->{$field});
        }

        $path = $request->file('file')->store('media', 'public');

        if ($path === false) {
            return response()->json([
                'success' => false,
                'message' => 'Gagal menyimpan file yang diunggah.',
            ], 500);
        }

        $media->{$field} = $path;
        $media->save();

        $media->load(['genres', 'owner']);

        return (new MediaResource($media))->additional([
            'message' => 'Upload '.$field.' berhasil.',
            'asset_url' => Media::resolveImageUrl($path),
        ]);
    }

    /**
     * DELETE /api/creator/studio/media/{id}/cover
     * DELETE /api/creator/studio/media/{id}/banner
     *
     * Menghapus aset gambar media.
     */
    public function destroy(Request $request, int $id, string $field): JsonResponse
    {
        if (! in_array($field, Media::IMAGE_FIELDS, true)) {
            return response()->json([
                'success' => false,
                'message' => 'Jenis aset tidak dikenali.',
            ], 422);
        }

        $media = Media::find($id);

        if (! $media) {
            return response()->json(['success' => false, 'message' => 'Konten tidak ditemukan.'], 404);
        }

        /** @var User $user */
        $user = $request->user('api');

        if (! $user->isAdmin() && $media->created_by !== $user->id) {
            return response()->json([
                'success' => false,
                'message' => 'Forbidden. Kamu hanya dapat menghapus aset konten milikmu.',
            ], 403);
        }

        if (Media::isUploadedAsset($media->{$field})) {
            Storage::disk('public')->delete($media->{$field});
        }

        $media->{$field} = null;
        $media->save();

        return response()->json([
            'success' => true,
            'message' => 'Aset '.$field.' berhasil dihapus.',
        ], 200);
    }
}
