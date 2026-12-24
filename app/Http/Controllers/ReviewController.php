<?php

namespace App\Http\Controllers;

use App\Models\Media;
use App\Models\Review;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class ReviewController extends Controller
{
    public function store(Request $request, int $mediaId)
    {
        $validated = $request->validate([
            'rating' => ['required', 'numeric', 'min:1', 'max:5'],
            'comment' => ['required', 'string', 'min:5', 'max:1000'],
        ]);

        Review::updateOrCreate(
            [
                'user_id' => Auth::id(),
                'media_id' => $mediaId,
            ],
            [
                'rating' => round($validated['rating'], 1),
                'comment' => $validated['comment'],
            ]
        );

        // Recalculate average rating for this media
        $avgScore = Review::where('media_id', $mediaId)->avg('rating');
        if ($avgScore) {
            Media::where('id', $mediaId)->update([
                'rating_score' => round($avgScore, 2),
            ]);
        }

        return back()->with('success', 'Ulasanmu berhasil dipublikasikan!');
    }

    public function destroy(int $id)
    {
        $review = Review::where('id', $id)->where('user_id', Auth::id())->firstOrFail();
        $mediaId = $review->media_id;
        $review->delete();

        $avgScore = Review::where('media_id', $mediaId)->avg('rating') ?? 0;
        Media::where('id', $mediaId)->update([
            'rating_score' => round($avgScore, 2),
        ]);

        return back()->with('success', 'Ulasanmu berhasil dihapus.');
    }
}
