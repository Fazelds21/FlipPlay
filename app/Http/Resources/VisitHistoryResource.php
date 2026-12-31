<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class VisitHistoryResource extends JsonResource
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
            'media_id' => $this->media_id,
            'visited_at' => $this->visited_at?->toISOString(),
            'visited_at_formatted' => $this->visited_at?->timezone('Asia/Jakarta')->format('d M Y, H:i:s'),
            'media' => new MediaResource($this->whenLoaded('media')),
        ];
    }
}
