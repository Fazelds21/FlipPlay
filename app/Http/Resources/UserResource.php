<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class UserResource extends JsonResource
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
            'username' => $this->username,
            'email' => $this->email,
            'avatar_url' => $this->avatar_url,
            'bio' => $this->bio,
            'role' => $this->role,
            'is_creator' => $this->role === 'creator',
            'is_admin' => $this->role === 'admin',
            'is_creator_verified' => (bool) $this->is_creator_verified,
            'can_access_creator_studio' => $this->role === 'creator' || $this->role === 'admin',
            'created_media_count' => $this->whenCounted('createdMedia'),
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
