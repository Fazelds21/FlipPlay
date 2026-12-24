<?php

namespace App\Http\Controllers;

use App\Models\UserFavorite;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;
use Inertia\Response;

class UserFavoriteController extends Controller
{
    public function index(Request $request): Response
    {
        $status = $request->input('status', 'all');

        $query = UserFavorite::with(['media.genres'])
            ->where('user_id', Auth::id());

        if (! empty($status) && $status !== 'all') {
            $query->where('status', $status);
        }

        $favorites = $query->latest('updated_at')->paginate(12)->withQueryString();

        return Inertia::render('Library/Index', [
            'favorites' => $favorites,
            'currentStatus' => $status,
        ]);
    }

    public function storeOrUpdate(Request $request, int $mediaId)
    {
        $validated = $request->validate([
            'status' => ['required', 'in:watching,reading,completed,plan_to_read,dropped'],
            'current_progress' => ['nullable', 'integer', 'min:0'],
            'is_favorite' => ['nullable', 'boolean'],
        ]);

        $favorite = UserFavorite::updateOrCreate(
            [
                'user_id' => Auth::id(),
                'media_id' => $mediaId,
            ],
            [
                'status' => $validated['status'],
                'current_progress' => $validated['current_progress'] ?? 0,
                'is_favorite' => $validated['is_favorite'] ?? true,
            ]
        );

        return back()->with('success', 'Status perpustakaan berhasil diperbarui!');
    }

    public function destroy(int $mediaId)
    {
        UserFavorite::where('user_id', Auth::id())
            ->where('media_id', $mediaId)
            ->delete();

        return back()->with('success', 'Media telah dihapus dari perpustakaanmu.');
    }
}
