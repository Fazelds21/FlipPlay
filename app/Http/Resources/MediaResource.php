<?php

namespace App\Http\Resources;

use App\Models\Media;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class MediaResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'title' => $this->title,
            'original_title' => $this->original_title,
            'slug' => $this->slug,
            'type' => $this->type,
            'status' => $this->status,
            'is_published' => (bool) $this->is_published,
            'synopsis' => $this->synopsis,
            'cover_image' => $this->cover_image,
            'banner_image' => $this->banner_image,
            // URL publik absolut untuk file hasil upload / URL eksternal
            'cover_url' => Media::resolveImageUrl($this->cover_image),
            'banner_url' => Media::resolveImageUrl($this->banner_image),
            'episodes' => $this->episodes,
            'chapters' => $this->chapters,
            'volumes' => $this->volumes,
            'rating_score' => $this->rating_score,
            'release_year' => $this->release_year,
            'created_at' => $this->created_at?->toISOString(),
            'updated_at' => $this->updated_at?->toISOString(),
            'owner' => new UserResource($this->whenLoaded('owner')),
            'can_edit' => $this->when(
                $request->user() !== null,
                fn () => $request->user()->isAdmin() || $this->created_by === $request->user()->id
            ),
            'genres' => GenreResource::collection($this->whenLoaded('genres')),
            'collected_by_users' => UserResource::collection($this->whenLoaded('favoritedByUsers')),
            'collection_details' => $this->whenPivotLoaded('user_favorites', function () {
                return [
                    'status' => $this->pivot->status,
                    'current_progress' => $this->pivot->current_progress,
                    'is_favorite' => (bool) $this->pivot->is_favorite,
                    'added_at' => $this->pivot->created_at?->toISOString(),
                ];
            }),
        ];
    }
}
