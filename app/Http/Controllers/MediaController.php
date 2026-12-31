<?php

namespace App\Http\Controllers;

use App\Models\Genre;
use App\Models\Media;
use App\Models\UserFavorite;
use App\Models\VisitHistory;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;
use Inertia\Response;

class MediaController extends Controller
{
    public function index(Request $request): Response
    {
        $search = $request->input('search');
        $type = $request->input('type', 'all');
        $genre = $request->input('genre');

        $query = Media::with('genres')
            ->search($search)
            ->type($type);

        if (! empty($genre)) {
            $query->whereHas('genres', function ($q) use ($genre) {
                $q->where('slug', $genre)->orWhere('name', $genre);
            });
        }

        $mediaList = $query->orderByDesc('rating_score')->paginate(12)->withQueryString();
        $genres = Genre::orderBy('name')->get();

        return Inertia::render('Home', [
            'mediaList' => $mediaList,
            'genres' => $genres,
            'filters' => [
                'search' => $search,
                'type' => $type,
                'genre' => $genre,
            ],
        ]);
    }

    public function show(string $slug): Response
    {
        $media = Media::with([
            'genres',
            'reviews.user',
            'relations.targetMedia',
        ])
            ->where('slug', $slug)
            ->orWhere('id', $slug)
            ->firstOrFail();

        $userFavorite = null;
        if (Auth::check()) {
            VisitHistory::recordVisit((int) Auth::id(), (int) $media->id);

            $userFavorite = UserFavorite::where('user_id', Auth::id())
                ->where('media_id', $media->id)
                ->first();
        }

        return Inertia::render('Media/Show', [
            'media' => $media,
            'userFavorite' => $userFavorite,
        ]);
    }
}
