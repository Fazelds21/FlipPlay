<?php

use App\Http\Controllers\AuthController;
use App\Http\Controllers\ContactController;
use App\Http\Controllers\MediaController;
use App\Http\Controllers\ReviewController;
use App\Http\Controllers\UserFavoriteController;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

/*
|--------------------------------------------------------------------------
| Web Routes - FlipPlay
|--------------------------------------------------------------------------
*/

// Dokumentasi API (Swagger UI)
Route::get('/api/docs', fn () => view('swagger'))->name('api.docs');
Route::redirect('/docs', '/api/docs');

// FlipPlay JWT API Client & Creator Studio (Modul 6)
Route::get('/app', fn () => Inertia::render('ApiClient/Index'))->name('api.client');
Route::redirect('/studio', '/app');

// Katalog & Detail Media (Public)
Route::get('/', [MediaController::class, 'index'])->name('home');
Route::get('/media/{slug}', [MediaController::class, 'show'])->name('media.show');

// Halaman Kontak (Public)
Route::get('/contact', [ContactController::class, 'show'])->name('contact.show');
Route::post('/contact', [ContactController::class, 'store'])->name('contact.store');

// Sinkronisasi sesi web <-> JWT untuk konsistensi antara Web Utama dan /app
Route::post('/session/sync-jwt', [AuthController::class, 'syncJwtSession'])->name('session.sync_jwt');
Route::post('/session/issue-jwt', [AuthController::class, 'issueJwtFromSession'])
    ->middleware('auth')
    ->name('session.issue_jwt');

// Guest Only (Login & Register)
Route::middleware('guest')->group(function () {
    Route::get('/login', [AuthController::class, 'showLogin'])->name('login');
    Route::post('/login', [AuthController::class, 'login']);
    Route::get('/register', [AuthController::class, 'showRegister'])->name('register');
    Route::post('/register', [AuthController::class, 'register']);
});

// Authenticated Users Only
Route::middleware('auth')->group(function () {
    Route::post('/logout', [AuthController::class, 'logout'])->name('logout');

    // My Library (Watchlist / Reading list)
    Route::get('/library', [UserFavoriteController::class, 'index'])->name('library.index');
    Route::post('/media/{mediaId}/favorite', [UserFavoriteController::class, 'storeOrUpdate'])->name('favorite.store');
    Route::delete('/media/{mediaId}/favorite', [UserFavoriteController::class, 'destroy'])->name('favorite.destroy');

    // Reviews
    Route::post('/media/{mediaId}/reviews', [ReviewController::class, 'store'])->name('review.store');
    Route::delete('/reviews/{id}', [ReviewController::class, 'destroy'])->name('review.destroy');
});
