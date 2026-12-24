<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class MediaRelation extends Model
{
    public $timestamps = false;

    protected $fillable = [
        'source_media_id',
        'target_media_id',
        'relation_type',
        'continue_at_chapter',
        'note',
    ];

    public function sourceMedia(): BelongsTo
    {
        return $this->belongsTo(Media::class, 'source_media_id');
    }

    public function targetMedia(): BelongsTo
    {
        return $this->belongsTo(Media::class, 'target_media_id');
    }
}
