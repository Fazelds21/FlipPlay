<?php

namespace Tests\Feature\Api;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class AuthApiTest extends TestCase
{
    use RefreshDatabase;

    protected function makeUser(array $overrides = []): User
    {
        return User::create(array_merge([
            'username' => 'alex',
            'email' => 'alex@example.com',
            'password' => Hash::make('password123'),
            'role' => User::ROLE_USER,
        ], $overrides));
    }

    public function test_register_returns_jwt_token_and_user(): void
    {
        $response = $this->postJson('/api/auth/register', [
            'username' => 'newuser',
            'email' => 'newuser@example.com',
            'password' => 'password123',
            'password_confirmation' => 'password123',
        ]);

        $response->assertStatus(201)
            ->assertJsonStructure([
                'data' => ['id', 'username', 'email', 'role'],
                'authorization' => ['access_token', 'token_type', 'expires_in'],
            ])
            ->assertJsonFragment(['role' => User::ROLE_USER]);

        $this->assertDatabaseHas('users', [
            'email' => 'newuser@example.com',
            'role' => User::ROLE_USER,
        ]);
    }

    public function test_register_fails_with_duplicate_email_and_weak_password(): void
    {
        $this->makeUser();

        $this->postJson('/api/auth/register', [
            'username' => 'another',
            'email' => 'alex@example.com',
            'password' => '123',
            'password_confirmation' => '123',
        ])->assertStatus(422)
            ->assertJsonValidationErrors(['email', 'password']);
    }

    public function test_login_with_email_and_username(): void
    {
        $this->makeUser();

        $this->postJson('/api/auth/login', [
            'login' => 'alex@example.com',
            'password' => 'password123',
        ])->assertStatus(200)
            ->assertJsonStructure(['authorization' => ['access_token']]);

        $this->postJson('/api/auth/login', [
            'login' => 'alex',
            'password' => 'password123',
        ])->assertStatus(200);
    }

    public function test_login_fails_with_wrong_password(): void
    {
        $this->makeUser();

        $this->postJson('/api/auth/login', [
            'login' => 'alex@example.com',
            'password' => 'wrong-password',
        ])->assertStatus(401);
    }

    public function test_me_requires_token(): void
    {
        $this->getJson('/api/me')->assertStatus(401);
    }

    public function test_me_returns_authenticated_user(): void
    {
        $user = $this->makeUser();

        $token = $this->postJson('/api/auth/login', [
            'login' => 'alex@example.com',
            'password' => 'password123',
        ])->json('authorization.access_token');

        $this->withToken($token)->getJson('/api/me')
            ->assertStatus(200)
            ->assertJsonFragment(['username' => $user->username])
            ->assertJsonPath('data.can_access_creator_studio', false);
    }

    public function test_logout_blacklists_token(): void
    {
        $this->makeUser();

        $token = $this->postJson('/api/auth/login', [
            'login' => 'alex@example.com',
            'password' => 'password123',
        ])->json('authorization.access_token');

        $this->withToken($token)->postJson('/api/auth/logout')
            ->assertStatus(200)
            ->assertJsonFragment(['success' => true]);

        // Token yang sudah di-blacklist tidak dapat dipakai lagi
        $this->withToken($token)->getJson('/api/me')->assertStatus(401);
    }

    public function test_user_can_upgrade_to_creator_and_receives_new_token(): void
    {
        $user = $this->makeUser();

        $token = $this->postJson('/api/auth/login', [
            'login' => 'alex@example.com',
            'password' => 'password123',
        ])->json('authorization.access_token');

        $this->withToken($token)->postJson('/api/creator/upgrade')
            ->assertStatus(200)
            ->assertJsonFragment(['role' => User::ROLE_CREATOR])
            ->assertJsonStructure(['authorization' => ['access_token']]);

        $this->assertDatabaseHas('users', ['id' => $user->id, 'role' => User::ROLE_CREATOR]);
    }
}
