<?php

namespace Tests\Feature\Api;

use App\Models\Media;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class CreatorStudioTest extends TestCase
{
    use RefreshDatabase;

    protected function creator(): array
    {
        $user = User::create([
            'username' => 'creator1',
            'email' => 'creator1@example.com',
            'password' => Hash::make('password123'),
            'role' => User::ROLE_CREATOR,
        ]);

        return [$user, $this->tokenFor($user)];
    }

    protected function tokenFor(User $user): string
    {
        return Auth::guard('api')->login($user);
    }

    public function test_creator_can_create_content(): void
    {
        [, $token] = $this->creator();

        $response = $this->withToken($token)->postJson('/api/creator/studio/media', [
            'title' => 'Konten Baru',
            'type' => 'manga',
            'status' => 'ongoing',
            'synopsis' => 'Deskripsi konten baru',
        ]);

        $response->assertStatus(201)
            ->assertJsonFragment(['title' => 'Konten Baru']);

        $this->assertDatabaseHas('media', [
            'title' => 'Konten Baru',
            'type' => 'manga',
        ]);
    }

    public function test_creator_can_create_content_with_cover_upload(): void
    {
        Storage::fake('public');
        [, $token] = $this->creator();

        $file = UploadedFile::fake()->image('cover.jpg', 600, 800);

        $response = $this->withToken($token)->post('/api/creator/studio/media', [
            'title' => 'Konten Dengan Cover',
            'type' => 'lightnovel',
            'cover_image' => $file,
        ], ['Accept' => 'application/json']);

        $response->assertStatus(201);

        $path = Media::where('title', 'Konten Dengan Cover')->value('cover_image');
        $this->assertNotNull($path);
        Storage::disk('public')->assertExists($path);
    }

    public function test_creator_can_list_only_their_own_content(): void
    {
        [$creator, $token] = $this->creator();

        $other = User::create([
            'username' => 'creator2',
            'email' => 'creator2@example.com',
            'password' => Hash::make('password123'),
            'role' => User::ROLE_CREATOR,
        ]);

        Media::create(['title' => 'Milik Saya', 'slug' => 'milik-saya', 'type' => 'manga', 'created_by' => $creator->id]);
        Media::create(['title' => 'Milik Orang', 'slug' => 'milik-orang', 'type' => 'manga', 'created_by' => $other->id]);

        $this->withToken($token)->getJson('/api/creator/studio/media')
            ->assertStatus(200)
            ->assertJsonFragment(['title' => 'Milik Saya'])
            ->assertJsonMissing(['title' => 'Milik Orang']);
    }

    public function test_creator_can_update_own_content(): void
    {
        [$creator, $token] = $this->creator();

        $media = Media::create([
            'title' => 'Judul Lama', 'slug' => 'judul-lama', 'type' => 'manga', 'created_by' => $creator->id,
        ]);

        $this->withToken($token)->putJson("/api/creator/studio/media/{$media->id}", [
            'title' => 'Judul Baru',
            'rating_score' => 8.5,
        ])->assertStatus(200)
            ->assertJsonFragment(['title' => 'Judul Baru']);

        $this->assertDatabaseHas('media', ['id' => $media->id, 'title' => 'Judul Baru']);
    }

    public function test_creator_cannot_update_other_creators_content(): void
    {
        [, $token] = $this->creator();

        $other = User::create([
            'username' => 'creator3',
            'email' => 'creator3@example.com',
            'password' => Hash::make('password123'),
            'role' => User::ROLE_CREATOR,
        ]);

        $media = Media::create([
            'title' => 'Punya Orang', 'slug' => 'punya-orang', 'type' => 'manga', 'created_by' => $other->id,
        ]);

        $this->withToken($token)->putJson("/api/creator/studio/media/{$media->id}", [
            'title' => 'Diubah Paksa',
        ])->assertStatus(403);
    }

    public function test_creator_can_delete_own_content(): void
    {
        [$creator, $token] = $this->creator();

        $media = Media::create([
            'title' => 'Akan Dihapus', 'slug' => 'akan-dihapus', 'type' => 'manga', 'created_by' => $creator->id,
        ]);

        $this->withToken($token)->deleteJson("/api/creator/studio/media/{$media->id}")
            ->assertStatus(200);

        $this->assertDatabaseMissing('media', ['id' => $media->id]);
    }

    public function test_plain_user_cannot_create_content(): void
    {
        $user = User::create([
            'username' => 'plain',
            'email' => 'plain@example.com',
            'password' => Hash::make('password123'),
            'role' => User::ROLE_USER,
        ]);

        $token = $this->tokenFor($user);

        $this->withToken($token)->postJson('/api/creator/studio/media', [
            'title' => 'Tidak Boleh',
            'type' => 'manga',
        ])->assertStatus(403);
    }
}
