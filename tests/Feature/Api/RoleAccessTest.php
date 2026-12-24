<?php

namespace Tests\Feature\Api;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class RoleAccessTest extends TestCase
{
    use RefreshDatabase;

    protected function userWithRole(string $role): array
    {
        $user = User::create([
            'username' => 'user_'.$role,
            'email' => $role.'@example.com',
            'password' => Hash::make('password123'),
            'role' => $role,
        ]);

        // Gunakan guard login agar token JWT baru selalu diterbitkan untuk user ini
        $token = Auth::guard('api')->login($user);

        return [$user, $token];
    }

    public function test_guest_cannot_access_creator_studio(): void
    {
        $this->getJson('/api/creator/studio/media')->assertStatus(401);
    }

    public function test_plain_user_is_forbidden_from_creator_studio(): void
    {
        [, $token] = $this->userWithRole(User::ROLE_USER);

        $this->withToken($token)
            ->getJson('/api/creator/studio/media')
            ->assertStatus(403)
            ->assertJsonFragment(['success' => false]);
    }

    public function test_creator_can_access_creator_studio(): void
    {
        [, $token] = $this->userWithRole(User::ROLE_CREATOR);

        $this->withToken($token)
            ->getJson('/api/creator/studio/media')
            ->assertStatus(200);
    }

    public function test_admin_can_access_creator_studio(): void
    {
        [, $token] = $this->userWithRole(User::ROLE_ADMIN);

        $this->withToken($token)
            ->getJson('/api/creator/studio/media')
            ->assertStatus(200);
    }

    public function test_only_admin_can_access_admin_endpoint(): void
    {
        [, $userToken] = $this->userWithRole(User::ROLE_USER);
        $this->withToken($userToken)->getJson('/api/admin/users')->assertStatus(403);
    }

    public function test_creator_is_forbidden_from_admin_endpoint(): void
    {
        [, $creatorToken] = $this->userWithRole(User::ROLE_CREATOR);
        $this->withToken($creatorToken)->getJson('/api/admin/users')->assertStatus(403);
    }

    public function test_admin_can_access_admin_endpoint(): void
    {
        [, $adminToken] = $this->userWithRole(User::ROLE_ADMIN);
        $this->withToken($adminToken)->getJson('/api/admin/users')->assertStatus(200);
    }
}
