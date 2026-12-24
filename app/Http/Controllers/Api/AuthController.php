<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\LoginRequest;
use App\Http\Requests\Api\RegisterRequest;
use App\Http\Requests\Api\UpdateProfileRequest;
use App\Http\Resources\UserResource;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use PHPOpenSourceSaver\JWTAuth\Exceptions\JWTException;
use PHPOpenSourceSaver\JWTAuth\JWTGuard;

class AuthController extends Controller
{
    /**
     * Resolve guard JWT dengan tipe yang tepat agar aman untuk analisis statis.
     */
    protected function guard(): JWTGuard
    {
        /** @var JWTGuard $guard */
        $guard = auth('api');

        return $guard;
    }

    /**
     * Registrasi user baru (role default: user).
     * Mengembalikan access token agar user langsung terautentikasi.
     */
    public function register(RegisterRequest $request): JsonResponse
    {
        $validated = $request->validated();

        $user = User::create([
            'username' => $validated['username'],
            'email' => $validated['email'],
            'password' => Hash::make($validated['password']),
            'role' => User::ROLE_USER,
            'avatar_url' => 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150',
        ]);

        $token = (string) $this->guard()->login($user);

        return $this->tokenResponse($user, $token, 201, 'Registrasi berhasil.');
    }

    /**
     * Login menggunakan email ATAU username.
     */
    public function login(LoginRequest $request): JsonResponse
    {
        $credentials = $request->validated();

        $field = filter_var($credentials['login'], FILTER_VALIDATE_EMAIL) ? 'email' : 'username';

        $token = $this->guard()->attempt([
            $field => $credentials['login'],
            'password' => $credentials['password'],
        ]);

        if (! is_string($token) || $token === '') {
            return response()->json([
                'success' => false,
                'message' => 'Kredensial tidak valid. Periksa email/username dan password.',
            ], 401);
        }

        /** @var User $user */
        $user = $this->guard()->user();

        return $this->tokenResponse($user, $token, 200, 'Login berhasil.');
    }

    /**
     * Data user yang sedang login.
     */
    public function me(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user('api');

        return response()->json([
            'success' => true,
            'data' => new UserResource($user->loadCount('createdMedia')),
        ]);
    }

    /**
     * Perbarui profil user yang sedang login (opsional upload avatar).
     */
    public function updateProfile(UpdateProfileRequest $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user('api');
        $validated = $request->validated();

        // Upload avatar (gambar, maks 1 MB)
        if ($request->hasFile('avatar')) {
            // Hapus avatar lama bila berupa file upload
            if ($user->avatar_url && ! Str::startsWith($user->avatar_url, ['http://', 'https://'])) {
                Storage::disk('public')->delete($user->avatar_url);
            }

            $path = $request->file('avatar')->store('avatars', 'public');
            if ($path !== false) {
                $user->avatar_url = Storage::disk('public')->url($path);
            }
        }

        if (array_key_exists('username', $validated)) {
            $user->username = $validated['username'];
        }
        if (array_key_exists('email', $validated)) {
            $user->email = $validated['email'];
        }
        if (array_key_exists('bio', $validated)) {
            $user->bio = $validated['bio'];
        }

        $user->save();

        return response()->json([
            'success' => true,
            'message' => 'Profil berhasil diperbarui.',
            'data' => new UserResource($user->fresh()),
        ]);
    }

    /**
     * Naikkan role user -> creator (Creator Studio access).
     * Hanya untuk role 'user'; admin/creator tidak perlu.
     */
    public function upgradeToCreator(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user('api');

        if ($user->isCreator() || $user->isAdmin()) {
            return response()->json([
                'success' => false,
                'message' => 'Akun ini sudah memiliki akses Creator Studio.',
            ], 409);
        }

        $user->forceFill(['role' => User::ROLE_CREATOR])->save();
        $fresh = $user->fresh();

        // Terbitkan token baru agar claim role pada payload JWT konsisten.
        $token = (string) $this->guard()->login($fresh);

        return response()->json([
            'success' => true,
            'message' => 'Selamat! Akun kamu sekarang berperan sebagai creator. Gunakan token baru berikut.',
            'data' => new UserResource($fresh),
            'authorization' => [
                'access_token' => $token,
                'token_type' => 'bearer',
                'expires_in' => $this->guard()->factory()->getTTL() * 60,
            ],
        ], 200);
    }

    /**
     * Logout: blacklist token yang sedang dipakai.
     */
    public function logout(Request $request): JsonResponse
    {
        try {
            $this->guard()->logout();
        } catch (JWTException $e) {
            return response()->json([
                'success' => false,
                'message' => 'Gagal logout: '.$e->getMessage(),
            ], 500);
        }

        return response()->json([
            'success' => true,
            'message' => 'Logout berhasil. Token telah di-blacklist.',
        ], 200);
    }

    /**
     * Format respons standar berisi token.
     */
    protected function tokenResponse(User $user, string $token, int $status, string $message): JsonResponse
    {
        return response()->json([
            'success' => true,
            'message' => $message,
            'data' => new UserResource($user),
            'authorization' => [
                'access_token' => $token,
                'token_type' => 'bearer',
                'expires_in' => $this->guard()->factory()->getTTL() * 60,
            ],
        ], $status);
    }
}
