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

class MediaUploadTest extends TestCase
{
    use RefreshDatabase;

    protected function creatorWithMedia(): array
    {
        $user = User::create([
            'username' => 'uploader',
            'email' => 'uploader@example.com',
            'password' => Hash::make('password123'),
            'role' => User::ROLE_CREATOR,
        ]);

        $media = Media::create([
            'title' => 'Media Upload',
            'slug' => 'media-upload',
            'type' => 'manga',
            'created_by' => $user->id,
        ]);

        return [$user, $media, $this->tokenFor($user)];
    }

    protected function tokenFor(User $user): string
    {
        return Auth::guard('api')->login($user);
    }

    public function test_creator_can_upload_cover_and_get_public_url(): void
    {
        Storage::fake('public');
        [, $media, $token] = $this->creatorWithMedia();

        $file = UploadedFile::fake()->image('cover.png', 800, 600);

        $response = $this->withToken($token)
            ->post("/api/creator/studio/media/{$media->id}/cover", ['file' => $file], ['Accept' => 'application/json']);

        $response->assertStatus(200)
            ->assertJsonStructure(['data' => ['cover_url']]);

        $media->refresh();
        $this->assertNotNull($media->cover_image);
        Storage::disk('public')->assertExists($media->cover_image);

        // URL publik harus mengandung /storage/
        $this->assertStringContainsString('/storage/', $response->json('data.cover_url'));
    }

    public function test_upload_rejects_invalid_file_type(): void
    {
        Storage::fake('public');
        [, $media, $token] = $this->creatorWithMedia();

        $file = UploadedFile::fake()->create('document.pdf', 100, 'application/pdf');

        $this->withToken($token)
            ->post("/api/creator/studio/media/{$media->id}/cover", ['file' => $file], ['Accept' => 'application/json'])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['file']);
    }

    public function test_upload_rejects_svg_file(): void
    {
        Storage::fake('public');
        [, $media, $token] = $this->creatorWithMedia();

        // SVG harus ditolak (mimes:jpg,jpeg,png,webp)
        $file = UploadedFile::fake()->create('icon.svg', 10, 'image/svg+xml');

        $this->withToken($token)
            ->post("/api/creator/studio/media/{$media->id}/cover", ['file' => $file], ['Accept' => 'application/json'])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['file']);
    }

    public function test_upload_rejects_file_exceeding_max_size(): void
    {
        Storage::fake('public');
        [, $media, $token] = $this->creatorWithMedia();

        // 5 MB > batas 4 MB
        $file = UploadedFile::fake()->image('huge.jpg')->size(5120);

        $this->withToken($token)
            ->post("/api/creator/studio/media/{$media->id}/cover", ['file' => $file], ['Accept' => 'application/json'])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['file']);
    }

    public function test_upload_requires_file(): void
    {
        Storage::fake('public');
        [, $media, $token] = $this->creatorWithMedia();

        $this->withToken($token)
            ->postJson("/api/creator/studio/media/{$media->id}/cover", [])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['file']);
    }

    public function test_plain_user_cannot_upload(): void
    {
        Storage::fake('public');
        [$creator, $media] = $this->creatorWithMedia();

        $plain = User::create([
            'username' => 'plainuploader',
            'email' => 'plainuploader@example.com',
            'password' => Hash::make('password123'),
            'role' => User::ROLE_USER,
        ]);

        $file = UploadedFile::fake()->image('cover.png');

        $this->withToken($this->tokenFor($plain))
            ->post("/api/creator/studio/media/{$media->id}/cover", ['file' => $file], ['Accept' => 'application/json'])
            ->assertStatus(403);
    }

    public function test_creator_cannot_upload_to_other_creators_media(): void
    {
        Storage::fake('public');
        [, $media] = $this->creatorWithMedia();

        $other = User::create([
            'username' => 'othercreator',
            'email' => 'othercreator@example.com',
            'password' => Hash::make('password123'),
            'role' => User::ROLE_CREATOR,
        ]);

        $file = UploadedFile::fake()->image('cover.png');

        $this->withToken($this->tokenFor($other))
            ->post("/api/creator/studio/media/{$media->id}/cover", ['file' => $file], ['Accept' => 'application/json'])
            ->assertStatus(403);
    }

    public function test_creator_can_delete_uploaded_cover(): void
    {
        Storage::fake('public');
        [, $media, $token] = $this->creatorWithMedia();

        $file = UploadedFile::fake()->image('cover.png');
        $this->withToken($token)
            ->post("/api/creator/studio/media/{$media->id}/cover", ['file' => $file], ['Accept' => 'application/json']);

        $path = $media->fresh()->cover_image;
        Storage::disk('public')->assertExists($path);

        $this->withToken($token)
            ->deleteJson("/api/creator/studio/media/{$media->id}/cover")
            ->assertStatus(200);

        Storage::disk('public')->assertMissing($path);
        $this->assertNull($media->fresh()->cover_image);
    }
}
