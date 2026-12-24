<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureUserHasRole
{
    /**
     * Middleware otorisasi berbasis role.
     *
     * Penggunaan pada route:
     *   ->middleware('role:creator')
     *   ->middleware('role:creator,admin')
     *
     * Mengasumsikan middleware authentication (auth:api) sudah dijalankan
     * lebih dulu sehingga $request->user() tersedia.
     */
    public function handle(Request $request, Closure $next, string ...$roles): Response
    {
        $user = $request->user();

        // Belum terautentikasi -> 401 (seharusnya ditangani middleware auth:api)
        if (! $user) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthenticated. Silakan login terlebih dahulu.',
            ], 401);
        }

        if (! in_array($user->role, $roles, true)) {
            return response()->json([
                'success' => false,
                'message' => 'Forbidden. Role "'.$user->role.'" tidak memiliki akses ke resource ini.',
                'required_roles' => array_values($roles),
            ], 403);
        }

        return $next($request);
    }
}
