<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class VisitHistory extends Model
{
    protected $fillable = [
        'user_id',
        'media_id',
        'visited_at',
    ];

    protected function casts(): array
    {
        return [
            'visited_at' => 'datetime',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function media(): BelongsTo
    {
        return $this->belongsTo(Media::class);
    }

    /**
     * Catat atau perbarui waktu kunjungan media untuk pengguna tertentu.
     * Menjamin tidak ada duplikasi dan waktu selalu ditentukan oleh backend.
     */
    public static function recordVisit(int $userId, int $mediaId): self
    {
        return static::updateOrCreate(
            [
                'user_id' => $userId,
                'media_id' => $mediaId,
            ],
            [
                'visited_at' => now(),
            ],
        );
    }
}
