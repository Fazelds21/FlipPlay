<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Facades\Storage;

class Media extends Model
{
    protected $fillable = [
        'created_by',
        'external_id',
        'title',
        'original_title',
        'slug',
        'type',
        'status',
        'is_published',
        'synopsis',
        'cover_image',
        'banner_image',
        'episodes',
        'chapters',
        'volumes',
        'rating_score',
        'release_year',
    ];

    protected $casts = [
        'rating_score' => 'float',
        'episodes' => 'integer',
        'chapters' => 'integer',
        'volumes' => 'integer',
        'release_year' => 'integer',
        'is_published' => 'boolean',
    ];

    /**
     * Kolom yang menyimpan path aset gambar hasil upload (relative ke disk publik).
     * Dipakai untuk menghasilkan URL publik dan untuk menghapus file lama.
     *
     * @var array<int, string>
     */
    public const IMAGE_FIELDS = ['cover_image', 'banner_image'];

    public function genres(): BelongsToMany
    {
        return $this->belongsToMany(Genre::class, 'media_genres');
    }

    /**
     * Pemilik konten (creator/admin) untuk Creator Studio.
     */
    public function owner(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function reviews(): HasMany
    {
        return $this->hasMany(Review::class)->latest();
    }

    public function favorites(): HasMany
    {
        return $this->hasMany(UserFavorite::class);
    }

    public function visitHistories(): HasMany
    {
        return $this->hasMany(VisitHistory::class);
    }

    public function favoritedByUsers(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'user_favorites', 'media_id', 'user_id')
            ->withPivot(['id', 'status', 'current_progress', 'is_favorite'])
            ->withTimestamps();
    }

    public function relations(): HasMany
    {
        return $this->hasMany(MediaRelation::class, 'source_media_id');
    }

    public function scopeSearch($query, ?string $search)
    {
        if (! empty($search)) {
            $query->where(function ($q) use ($search) {
                $q->where('title', 'like', "%{$search}%")
                    ->orWhere('original_title', 'like', "%{$search}%");
            });
        }

        return $query;
    }

    public function scopeType($query, ?string $type)
    {
        if (! empty($type) && $type !== 'all') {
            $query->where('type', $type);
        }

        return $query;
    }

    /**
     * Scope: batasi konten berdasarkan pemilik (Creator Studio).
     * Admin dapat melihat semua konten (lihat CreatorStudioController).
     */
    public function scopeOwnedBy($query, User $user)
    {
        return $query->where('created_by', $user->id);
    }

    /*
    |--------------------------------------------------------------------------
    | Asset URL Helpers
    |--------------------------------------------------------------------------
    */

    /**
     * Ubah nilai kolom gambar menjadi URL publik.
     *
     * - Bila nilai berupa URL absolut (mis. data seeder dari Unsplash), kembalikan apa adanya.
     * - Bila berupa path relatif pada disk publik (hasil upload), hasilkan URL via Storage.
     */
    public static function resolveImageUrl(?string $value): ?string
    {
        if (empty($value)) {
            return null;
        }

        if (str_starts_with($value, 'http://') || str_starts_with($value, 'https://')) {
            return $value;
        }

        return Storage::disk('public')->url($value);
    }

    /**
     * Apakah nilai kolom gambar merupakan file hasil upload (bukan URL eksternal).
     */
    public static function isUploadedAsset(?string $value): bool
    {
        return ! empty($value)
            && ! str_starts_with($value, 'http://')
            && ! str_starts_with($value, 'https://');
    }
}
