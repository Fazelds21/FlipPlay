<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rules\Password;
use Inertia\Inertia;
use Inertia\Response;

class AuthController extends Controller
{
    public function showLogin(): Response
    {
        return Inertia::render('Auth/Login');
    }

    public function login(Request $request)
    {
        $credentials = $request->validate([
            'email' => ['required', 'string'],
            'password' => ['required', 'string'],
        ]);

        // Support login using either email or username
        $fieldType = filter_var($credentials['email'], FILTER_VALIDATE_EMAIL) ? 'email' : 'username';
        $attemptData = [
            $fieldType => $credentials['email'],
            'password' => $credentials['password'],
        ];

        if (Auth::attempt($attemptData, $request->boolean('remember'))) {
            $request->session()->regenerate();

            return redirect()->intended('/')->with('success', 'Selamat datang kembali, '.Auth::user()->username.'!');
        }

        return back()->withErrors([
            'email' => 'Akun atau kata sandi yang kamu masukkan tidak cocok.',
        ])->onlyInput('email');
    }

    public function showRegister(): Response
    {
        return Inertia::render('Auth/Register');
    }

    public function register(Request $request)
    {
        $validated = $request->validate([
            'username' => ['required', 'string', 'min:3', 'max:50', 'unique:users,username'],
            'email' => ['required', 'string', 'email', 'max:100', 'unique:users,email'],
            'password' => ['required', 'string', Password::min(6), 'confirmed'],
        ]);

        $user = User::create([
            'username' => $validated['username'],
            'email' => $validated['email'],
            'password' => Hash::make($validated['password']),
            'avatar_url' => 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150',
            'role' => 'user',
        ]);

        Auth::login($user);
        $request->session()->regenerate();

        return redirect('/')->with('success', 'Registrasi berhasil! Selamat datang di FlipPlay.');
    }

    public function logout(Request $request)
    {
        Auth::logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return redirect('/')->with('success', 'Kamu telah keluar dari akun.');
    }

    /**
     * Sinkronisasi session web berdasarkan JWT Bearer token yang valid dari /app.
     */
    public function syncJwtSession(Request $request)
    {
        /** @var User|null $jwtUser */
        $jwtUser = auth('api')->user();

        if (! $jwtUser) {
            return response()->json(['success' => false, 'message' => 'Unauthorized'], 401);
        }

        Auth::guard('web')->login($jwtUser);
        $request->session()->regenerate();

        return response()->json(['success' => true, 'role' => $jwtUser->role]);
    }

    /**
     * Terbitkan token JWT dari session web aktif agar pengguna yang login lewat /login
     * langsung terautentikasi saat membuka Creator Studio (/app?tab=studio).
     */
    public function issueJwtFromSession(Request $request)
    {
        /** @var User $user */
        $user = $request->user();

        /** @var \PHPOpenSourceSaver\JWTAuth\JWTGuard $guard */
        $guard = auth('api');
        $token = (string) $guard->login($user);

        return response()->json([
            'success' => true,
            'data' => new \App\Http\Resources\UserResource($user),
            'authorization' => [
                'access_token' => $token,
                'token_type' => 'bearer',
                'expires_in' => $guard->factory()->getTTL() * 60,
            ],
        ]);
    }
}
