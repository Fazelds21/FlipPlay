<?php

namespace Tests\Feature;

use App\Models\Media;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Auth;
use Tests\TestCase;

class MediaApiTest extends TestCase
{
    use RefreshDatabase;

    /*
    |--------------------------------------------------------------------------
    | PUBLIC ROUTES (tanpa token)
    |--------------------------------------------------------------------------
    */

    public function test_can_list_media_via_api_without_token(): void
    {
        Media::create([
            'title' => 'Frieren: Beyond Journey\'s End',
            'slug' => 'frieren-beyond-journeys-end',
            'type' => 'anime',
        ]);

        $response = $this->getJson('/api/media');

        $response->assertStatus(200)
            ->assertJsonStructure([
                'data' => [
                    '*' => ['id', 'title', 'slug', 'type'],
                ],
            ]);
    }

    public function test_can_search_media_by_title(): void
    {
        Media::create(['title' => 'Attack on Titan', 'slug' => 'attack-on-titan', 'type' => 'anime']);
        Media::create(['title' => 'Naruto Shippuden', 'slug' => 'naruto-shippuden', 'type' => 'anime']);

        $response = $this->getJson('/api/media?search=Titan');

        $response->assertStatus(200)
            ->assertJsonFragment(['title' => 'Attack on Titan'])
            ->assertJsonMissing(['title' => 'Naruto Shippuden']);
    }

    public function test_can_filter_media_by_type_manga_and_lightnovel(): void
    {
        Media::create(['title' => 'Anime A', 'slug' => 'anime-a', 'type' => 'anime']);
        Media::create(['title' => 'Manga B', 'slug' => 'manga-b', 'type' => 'manga']);
        Media::create(['title' => 'Novel C', 'slug' => 'novel-c', 'type' => 'lightnovel']);

        $this->getJson('/api/media?type=manga')
            ->assertStatus(200)
            ->assertJsonFragment(['title' => 'Manga B'])
            ->assertJsonMissing(['title' => 'Anime A']);

        $this->getJson('/api/media?type=lightnovel')
            ->assertStatus(200)
            ->assertJsonFragment(['title' => 'Novel C'])
            ->assertJsonMissing(['title' => 'Anime A']);
    }

    public function test_meta_types_endpoint_returns_counts_per_type(): void
    {
        Media::create(['title' => 'Anime A', 'slug' => 'anime-a', 'type' => 'anime']);
        Media::create(['title' => 'Manga B', 'slug' => 'manga-b', 'type' => 'manga']);
        Media::create(['title' => 'Novel C', 'slug' => 'novel-c', 'type' => 'lightnovel']);

        $this->getJson('/api/meta/types')
            ->assertStatus(200)
            ->assertJsonFragment(['key' => 'anime', 'total' => 1])
            ->assertJsonFragment(['key' => 'manga', 'total' => 1])
            ->assertJsonFragment(['key' => 'lightnovel', 'total' => 1]);
    }

    public function test_can_show_single_media_with_relations(): void
    {
        $media = Media::create(['title' => 'Chainsaw Man', 'slug' => 'chainsaw-man', 'type' => 'anime']);

        $user = User::create([
            'username' => 'testuser',
            'email' => 'test@example.com',
            'password' => 'secret123',
        ]);

        $user->mediaCollection()->attach($media->id, [
            'status' => 'completed',
            'current_progress' => 12,
        ]);

        $this->getJson("/api/media/{$media->id}")
            ->assertStatus(200)
            ->assertJsonFragment(['title' => 'Chainsaw Man'])
            ->assertJsonStructure([
                'data' => [
                    'id',
                    'title',
                    'collected_by_users' => [
                        '*' => ['id', 'username', 'collection_details'],
                    ],
                ],
            ]);
    }

    /*
    |--------------------------------------------------------------------------
    | PUBLIC WRITE ROUTE TIDAK LAGI TERSEDIA (dipindah ke Creator Studio)
    |--------------------------------------------------------------------------
    */

    public function test_public_cannot_create_media_via_old_endpoint(): void
    {
        // POST /api/media tidak lagi terdaftar -> 405 Method Not Allowed
        $this->postJson('/api/media', [
            'title' => 'Solo Leveling Season 2',
            'type' => 'anime',
        ])->assertStatus(405);
    }

    /*
    |--------------------------------------------------------------------------
    | PROTECTED COLLECTION ROUTES
    |--------------------------------------------------------------------------
    */

    public function test_collection_requires_authentication(): void
    {
        $user = User::create([
            'username' => 'collector',
            'email' => 'collector@example.com',
            'password' => 'secret123',
        ]);

        $this->getJson("/api/users/{$user->id}/collection")
            ->assertStatus(401);
    }

    public function test_can_add_media_to_own_collection_and_fails_on_duplicate(): void
    {
        $user = User::create([
            'username' => 'collector',
            'email' => 'collector@example.com',
            'password' => 'secret123',
        ]);

        $media = Media::create(['title' => 'Bleach', 'slug' => 'bleach', 'type' => 'anime']);

        $token = Auth::guard('api')->login($user);

        $this->withToken($token)->postJson("/api/users/{$user->id}/collection", [
            'media_id' => $media->id,
            'status' => 'watching',
            'current_progress' => 12,
        ])->assertStatus(201)
            ->assertJsonFragment(['message' => 'Media berhasil ditambahkan ke koleksi pengguna.']);

        $this->withToken($token)->postJson("/api/users/{$user->id}/collection", [
            'media_id' => $media->id,
        ])->assertStatus(422)
            ->assertJsonValidationErrors(['media_id']);

        $this->withToken($token)->getJson("/api/users/{$user->id}/collection")
            ->assertStatus(200)
            ->assertJsonFragment(['title' => 'Bleach']);

        $this->withToken($token)->deleteJson("/api/users/{$user->id}/collection/{$media->id}")
            ->assertStatus(200);
    }

    public function test_user_cannot_access_other_users_collection(): void
    {
        $owner = User::create([
            'username' => 'owner',
            'email' => 'owner@example.com',
            'password' => 'secret123',
        ]);

        $other = User::create([
            'username' => 'other',
            'email' => 'other@example.com',
            'password' => 'secret123',
        ]);

        $token = Auth::guard('api')->login($other);

        $this->withToken($token)->getJson("/api/users/{$owner->id}/collection")
            ->assertStatus(403);
    }
}
