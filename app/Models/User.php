<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use PHPOpenSourceSaver\JWTAuth\Contracts\JWTSubject;

class User extends Authenticatable implements JWTSubject
{
    use HasFactory, Notifiable;

    public const ROLE_USER = 'user';

    public const ROLE_CREATOR = 'creator';

    public const ROLE_ADMIN = 'admin';

    /**
     * @var array<int, string>
     */
    protected $fillable = [
        'username',
        'email',
        'password',
        'avatar_url',
        'bio',
        'role',
        'is_creator_verified',
    ];

    /**
     * @var array<int, string>
     */
    protected $hidden = [
        'password',
        'remember_token',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'password' => 'hashed',
            'is_creator_verified' => 'boolean',
        ];
    }

    /*
    |--------------------------------------------------------------------------
    | JWTSubject Implementation
    |--------------------------------------------------------------------------
    */

    /**
     * Nilai yang akan disimpan pada claim "sub" token JWT.
     */
    public function getJWTIdentifier(): mixed
    {
        return $this->getKey();
    }

    /**
     * Custom claims tambahan pada payload JWT.
     *
     * @return array<string, mixed>
     */
    public function getJWTCustomClaims(): array
    {
        return [
            'role' => $this->role,
        ];
    }

    /*
    |--------------------------------------------------------------------------
    | Relations
    |--------------------------------------------------------------------------
    */

    public function reviews(): HasMany
    {
        return $this->hasMany(Review::class);
    }

    public function favorites(): HasMany
    {
        return $this->hasMany(UserFavorite::class);
    }

    public function visitHistories(): HasMany
    {
        return $this->hasMany(VisitHistory::class)->orderByDesc('visited_at');
    }

    /**
     * Konten yang dibuat oleh user melalui Creator Studio.
     */
    public function createdMedia(): HasMany
    {
        return $this->hasMany(Media::class, 'created_by');
    }

    public function mediaCollection(): BelongsToMany
    {
        return $this->belongsToMany(Media::class, 'user_favorites', 'user_id', 'media_id')
            ->withPivot(['id', 'status', 'current_progress', 'is_favorite'])
            ->withTimestamps();
    }

    /*
    |--------------------------------------------------------------------------
    | Role Helpers
    |--------------------------------------------------------------------------
    */

    public function hasRole(string ...$roles): bool
    {
        return in_array($this->role, $roles, true);
    }

    public function isCreator(): bool
    {
        return $this->hasRole(self::ROLE_CREATOR);
    }

    public function isAdmin(): bool
    {
        return $this->hasRole(self::ROLE_ADMIN);
    }

    /**
     * Admin dan creator sama-sama boleh mengakses Creator Studio.
     */
    public function canAccessCreatorStudio(): bool
    {
        return $this->hasRole(self::ROLE_CREATOR, self::ROLE_ADMIN);
    }
}
