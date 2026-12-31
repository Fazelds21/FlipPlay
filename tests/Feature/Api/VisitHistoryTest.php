<?php

namespace Tests\Feature\Api;

use App\Models\Media;
use App\Models\User;
use App\Models\VisitHistory;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class VisitHistoryTest extends TestCase
{
    use RefreshDatabase;

    private function createUser(string $username = 'visitor'): User
    {
        return User::create([
            'username' => $username,
            'email' => "{$username}@example.com",
            'password' => Hash::make('password123'),
            'role' => User::ROLE_USER,
        ]);
    }

    private function createMedia(string $title, string $slug): Media
    {
        return Media::create([
            'title' => $title,
            'slug' => $slug,
            'type' => 'anime',
            'status' => 'ongoing',
            'is_published' => true,
        ]);
    }

    public function test_guest_cannot_access_visit_history_endpoints(): void
    {
        $this->getJson('/api/visit-history')->assertStatus(401);
        $this->deleteJson('/api/visit-history/1')->assertStatus(401);
    }

    public function test_viewing_media_detail_automatically_records_visit_for_authenticated_user(): void
    {
        $user = $this->createUser('alice');
        $media = $this->createMedia('Frieren', 'frieren');

        /** @var string $token */
        $token = auth('api')->login($user);

        $this->withHeader('Authorization', "Bearer {$token}")
            ->getJson("/api/media/{$media->id}")
            ->assertStatus(200)
            ->assertJsonFragment(['title' => 'Frieren']);

        $this->assertDatabaseHas('visit_histories', [
            'user_id' => $user->id,
            'media_id' => $media->id,
        ]);
    }

    public function test_revisiting_media_updates_timestamp_without_duplication_and_moves_to_top(): void
    {
        $user = $this->createUser('bob');
        $mediaA = $this->createMedia('Media Pertama', 'media-pertama');
        $mediaB = $this->createMedia('Media Kedua', 'media-kedua');

        /** @var string $token */
        $token = auth('api')->login($user);

        // Kunjungi Media A lebih dulu (simulasikan 10 menit lalu)
        $this->travel(-10)->minutes();
        $this->withHeader('Authorization', "Bearer {$token}")
            ->getJson("/api/media/{$mediaA->id}")
            ->assertStatus(200);

        // Kunjungi Media B (5 menit lalu)
        $this->travel(5)->minutes();
        $this->withHeader('Authorization', "Bearer {$token}")
            ->getJson("/api/media/{$mediaB->id}")
            ->assertStatus(200);

        // Kunjungi ulang Media A sekarang -> harus pindah ke paling atas & tidak duplikat
        $this->travel(5)->minutes();
        $this->withHeader('Authorization', "Bearer {$token}")
            ->getJson("/api/media/{$mediaA->id}")
            ->assertStatus(200);

        $this->assertSame(2, VisitHistory::where('user_id', $user->id)->count());

        $response = $this->withHeader('Authorization', "Bearer {$token}")
            ->getJson('/api/visit-history')
            ->assertStatus(200);

        $ids = collect($response->json('data'))->pluck('media_id')->all();
        $this->assertSame([$mediaA->id, $mediaB->id], $ids);
    }

    public function test_user_can_only_view_and_delete_their_own_visit_history(): void
    {
        $userA = $this->createUser('user_a');
        $userB = $this->createUser('user_b');
        $mediaA = $this->createMedia('Anime A', 'anime-a');
        $mediaB = $this->createMedia('Anime B', 'anime-b');

        VisitHistory::recordVisit($userA->id, $mediaA->id);
        VisitHistory::recordVisit($userB->id, $mediaB->id);

        /** @var string $tokenA */
        $tokenA = auth('api')->login($userA);

        // User A hanya melihat miliknya sendiri
        $list = $this->withHeader('Authorization', "Bearer {$tokenA}")
            ->getJson('/api/visit-history')
            ->assertStatus(200);

        $this->assertSame([$mediaA->id], collect($list->json('data'))->pluck('media_id')->all());

        // User A tidak bisa menghapus riwayat milik User B
        $this->withHeader('Authorization', "Bearer {$tokenA}")
            ->deleteJson("/api/visit-history/{$mediaB->id}")
            ->assertStatus(404);

        $this->assertDatabaseHas('visit_histories', [
            'user_id' => $userB->id,
            'media_id' => $mediaB->id,
        ]);

        // User A berhasil menghapus riwayat miliknya sendiri
        $this->withHeader('Authorization', "Bearer {$tokenA}")
            ->deleteJson("/api/visit-history/{$mediaA->id}")
            ->assertStatus(200);

        $this->assertDatabaseMissing('visit_histories', [
            'user_id' => $userA->id,
            'media_id' => $mediaA->id,
        ]);
    }

    public function test_web_media_detail_also_records_visit_when_authenticated(): void
    {
        $user = $this->createUser('web_user');
        $media = $this->createMedia('Web Detail Anime', 'web-detail-anime');

        $this->actingAs($user)
            ->get("/media/{$media->slug}")
            ->assertStatus(200);

        $this->assertDatabaseHas('visit_histories', [
            'user_id' => $user->id,
            'media_id' => $media->id,
        ]);
    }
}
