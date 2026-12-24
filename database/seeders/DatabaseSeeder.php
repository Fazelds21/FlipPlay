<?php

namespace Database\Seeders;

use App\Models\Media;
use App\Models\MediaRelation;
use App\Models\Review;
use App\Models\User;
use App\Models\UserFavorite;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        // 1. Seed Genres
        $this->call(GenreSeeder::class);

        // 2. Seed Default Users
        $admin = User::updateOrCreate(
            ['email' => 'admin@flipplay.id'],
            [
                'username' => 'admin',
                'password' => Hash::make('password123'),
                'avatar_url' => 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150',
                'role' => 'admin',
            ]
        );

        $user = User::updateOrCreate(
            ['email' => 'alex@example.com'],
            [
                'username' => 'alex_pratama',
                'password' => Hash::make('password123'),
                'avatar_url' => 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150',
                'role' => 'user',
            ]
        );

        // Akun creator untuk pengujian Creator Studio (role-based access)
        $creator = User::updateOrCreate(
            ['email' => 'creator@flipplay.id'],
            [
                'username' => 'creator_flip',
                'password' => Hash::make('password123'),
                'avatar_url' => 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150',
                'bio' => 'Official creator FlipPlay.',
                'role' => 'creator',
                'is_creator_verified' => true,
            ]
        );

        // 3. Seed Media (Anime, Manga, Light Novel) — per tipe agar tidak kosong
        $this->call(MediaCatalogSeeder::class);

        // 4. Seed Media Relations ("Watch to Read")
        $afterRainAnime = Media::where('slug', 'like', 'after-rain%')->where('type', 'anime')->first();
        $afterRainManga = Media::where('slug', 'like', 'after-rain-manga%')->where('type', 'manga')->first();

        if ($afterRainAnime && $afterRainManga) {
            MediaRelation::updateOrCreate(
                [
                    'source_media_id' => $afterRainAnime->id,
                    'target_media_id' => $afterRainManga->id,
                ],
                [
                    'relation_type' => 'source_material',
                    'continue_at_chapter' => 'Chapter 28',
                    'note' => 'Anime mengadaptasi Chapter 1-27. Lanjutkan membaca manga mulai dari Chapter 28!',
                ]
            );
        }

        // 5. Seed Initial Reviews & User Favorites
        if ($afterRainAnime && $user) {
            Review::updateOrCreate(
                [
                    'user_id' => $user->id,
                    'media_id' => $afterRainAnime->id,
                ],
                [
                    'rating' => 4.9,
                    'comment' => 'Animasi dan musik latarnya luar biasa emosional, sangat direkomendasikan untuk pecinta romance slice-of-life!',
                ]
            );

            UserFavorite::updateOrCreate(
                [
                    'user_id' => $user->id,
                    'media_id' => $afterRainAnime->id,
                ],
                [
                    'status' => 'completed',
                    'current_progress' => 12,
                    'is_favorite' => true,
                ]
            );
        }

        $luminous = Media::where('slug', 'like', 'luminous%')->first();
        if ($luminous && $user) {
            Review::updateOrCreate(
                [
                    'user_id' => $user->id,
                    'media_id' => $luminous->id,
                ],
                [
                    'rating' => 5.0,
                    'comment' => 'Art style di manganya sangat detail dan ceritanya seru! Karakter utamanya berkembang sangat baik.',
                ]
            );

            UserFavorite::updateOrCreate(
                [
                    'user_id' => $user->id,
                    'media_id' => $luminous->id,
                ],
                [
                    'status' => 'reading',
                    'current_progress' => 15,
                    'is_favorite' => true,
                ]
            );
        }
    }
}
