<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CreatorStudioController;
use App\Http\Controllers\Api\MediaController;
use App\Http\Controllers\Api\MediaUploadController;
use App\Http\Controllers\Api\UserCollectionController;
use App\Http\Controllers\Api\VisitHistoryController;
use App\Http\Resources\UserResource;
use App\Models\Genre;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| FlipPlay API Routes (Modul 5)
|--------------------------------------------------------------------------
| Struktur:
|  1. PUBLIC     - tanpa token (katalog, auth guest)
|  2. AUTH       - wajib Bearer Token (auth:api)
|  3. CREATOR    - wajib token + role creator/admin
|  4. ADMIN      - wajib token + role admin
|--------------------------------------------------------------------------
*/

// ============================================================
// 1. PUBLIC ROUTES (tanpa autentikasi)
// ============================================================

Route::prefix('auth')->name('api.auth.')->group(function () {
    Route::post('register', [AuthController::class, 'register'])->name('register');
    Route::post('login', [AuthController::class, 'login'])->name('login');
});

// Katalog media publik (read-only)
Route::get('media', [MediaController::class, 'index'])->name('api.media.index');
Route::get('media/{media}', [MediaController::class, 'show'])->name('api.media.show');
Route::get('meta/types', [MediaController::class, 'types'])->name('api.meta.types');

// Daftar genre
Route::get('genres', fn () => response()->json([
    'success' => true,
    'data' => Genre::orderBy('name')->get(['id', 'name', 'slug']),
]))->name('api.genres.index');

// ============================================================
// 2. AUTHENTICATED ROUTES (wajib JWT)
// ============================================================

Route::middleware('auth:api')->group(function () {
    Route::post('auth/logout', [AuthController::class, 'logout'])->name('api.auth.logout');

    Route::get('me', [AuthController::class, 'me'])->name('api.me');
    Route::put('me', [AuthController::class, 'updateProfile'])->name('api.me.update');
    Route::patch('me', [AuthController::class, 'updateProfile'])->name('api.me.update.patch');

    // Naikkan role user -> creator agar bisa mengakses Creator Studio
    Route::post('creator/upgrade', [AuthController::class, 'upgradeToCreator'])->name('api.creator.upgrade');

    // Koleksi media milik pengguna (dibatasi ke pemiliknya)
    Route::prefix('users/{userId}/collection')->group(function () {
        Route::get('/', [UserCollectionController::class, 'index'])->name('api.users.collection.index');
        Route::post('/', [UserCollectionController::class, 'store'])->name('api.users.collection.store');
        Route::delete('/{mediaId}', [UserCollectionController::class, 'destroy'])->name('api.users.collection.destroy');
    });

    // Riwayat kunjungan media milik pengguna yang sedang login
    Route::get('visit-history', [VisitHistoryController::class, 'index'])->name('api.visit_history.index');
    Route::delete('visit-history/{mediaId}', [VisitHistoryController::class, 'destroy'])->name('api.visit_history.destroy');
});

// ============================================================
// 3. CREATOR STUDIO (wajib token + role creator/admin)
// ============================================================

Route::middleware(['auth:api', 'role:creator,admin'])
    ->prefix('creator/studio')
    ->name('api.creator.studio.')
    ->group(function () {
        // CRUD konten
        Route::get('media', [CreatorStudioController::class, 'index'])->name('media.index');
        Route::post('media', [CreatorStudioController::class, 'store'])->name('media.store');
        Route::get('media/{id}', [CreatorStudioController::class, 'show'])->name('media.show');
        Route::put('media/{id}', [CreatorStudioController::class, 'update'])->name('media.update');
        Route::patch('media/{id}', [CreatorStudioController::class, 'update'])->name('media.update.patch');
        Route::delete('media/{id}', [CreatorStudioController::class, 'destroy'])->name('media.destroy');

        // File upload aset media (multipart/form-data, field: file)
        Route::post('media/{id}/cover', [MediaUploadController::class, 'upload'])
            ->defaults('field', 'cover_image')
            ->name('media.cover.upload');
        Route::post('media/{id}/banner', [MediaUploadController::class, 'upload'])
            ->defaults('field', 'banner_image')
            ->name('media.banner.upload');

        Route::delete('media/{id}/cover', [MediaUploadController::class, 'destroy'])
            ->defaults('field', 'cover_image')
            ->name('media.cover.destroy');
        Route::delete('media/{id}/banner', [MediaUploadController::class, 'destroy'])
            ->defaults('field', 'banner_image')
            ->name('media.banner.destroy');
    });

// ============================================================
// 4. ADMIN ONLY (contoh role-based access tambahan)
// ============================================================

Route::middleware(['auth:api', 'role:admin'])->prefix('admin')->name('api.admin.')->group(function () {
    Route::get('users', fn (Request $request) => response()->json([
        'success' => true,
        'data' => UserResource::collection(
            User::query()->orderBy('id')->paginate((int) $request->input('per_page', 15))
        ),
    ]))->name('users.index');
});
