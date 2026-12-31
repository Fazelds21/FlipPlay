# Implementation Plan — Fitur Riwayat Kunjungan (Visit History)

Dokumen ini menjadi acuan teknis untuk implementasi fitur **Riwayat Kunjungan Media** pada aplikasi **FlipPlay** sesuai kebutuhan fitur, aturan bisnis, dan ketentuan teknis.

---

## 1. Kebutuhan Fitur & Aturan Bisnis

1. **Pencatatan Kunjungan Otomatis:**
   - Saat pengguna yang terautentikasi membuka halaman/endpoint detail media (`GET /api/media/{media}` atau `GET /media/{slug}`), sistem otomatis mencatat kunjungan tanpa tombol atau input tambahan.
2. **Daftar Riwayat Kunjungan (Tanpa Duplikasi):**
   - Media yang sama hanya boleh muncul **satu kali** di daftar riwayat kunjungan pengguna.
   - Jika media yang sama dikunjungi ulang, waktu kunjungannya (`visited_at`) diperbarui menggunakan timestamp backend (`now()`), sehingga otomatis naik ke posisi teratas.
3. **Urutan & Kepemilikan Data:**
   - Riwayat kunjungan diurutkan dari yang terbaru ke terlama (`ORDER BY visited_at DESC`) di sisi backend.
   - Pengguna hanya dapat melihat dan menghapus riwayat kunjungan miliknya sendiri (identitas diambil langsung dari pengguna yang sedang terautentikasi via JWT `auth:api` atau session `Auth::user()`).
4. **Hapus Item Riwayat:**
   - Pengguna dapat menghapus media tertentu dari daftar riwayat kunjungannya (`DELETE /api/visit-history/{mediaId}`).

---

## 2. Rancangan Database

### Tabel Baru: `visit_histories`

| Kolom | Tipe | Keterangan |
| :--- | :--- | :--- |
| `id` | `bigint unsigned` (PK) | ID riwayat kunjungan |
| `user_id` | `bigint unsigned` (FK → `users.id`, `cascadeOnDelete`) | ID pengguna yang berkunjung |
| `media_id` | `bigint unsigned` (FK → `media.id`, `cascadeOnDelete`) | ID media yang dikunjungi |
| `visited_at` | `timestamp` | Waktu kunjungan terakhir (ditentukan backend) |
| `created_at`, `updated_at` | `timestamp` | Timestamp standar Laravel |

**Constraints & Index:**
- `unique(['user_id', 'media_id'])` — menjamin tidak ada duplikasi media per pengguna di level database.
- `index(['user_id', 'visited_at'])` — mempercepat pengurutan riwayat terbaru ke terlama.

---

## 3. Rancangan Backend

1. **Migration:** `database/migrations/2026_12_31_000001_create_table_visit_histories.php`
2. **Model:** `app/Models/VisitHistory.php`
   - Relasi `belongsTo(User::class)` dan `belongsTo(Media::class)`.
   - Helper statis `VisitHistory::recordVisit(int $userId, int $mediaId): self` menggunakan `updateOrCreate(['user_id' => $userId, 'media_id' => $mediaId], ['visited_at' => now()])` agar bebas duplikasi dan selalu memperbarui `visited_at`.
3. **Relasi pada Model Existing:**
   - `User::visitHistories(): HasMany`
   - `Media::visitHistories(): HasMany`
4. **API Resource:** `app/Http/Resources/VisitHistoryResource.php`
   - Mengembalikan `id`, `media_id`, `visited_at` (ISO 8601), `visited_at_formatted`, dan objek `media` (`MediaResource`).
5. **Auto-Record di Detail Media:**
   - `App\Http\Controllers\Api\MediaController@show`: bila `auth('api')->user()` tersedia, panggil `VisitHistory::recordVisit($user->id, $media->id)`.
   - `App\Http\Controllers\MediaController@show`: bila `Auth::user()` tersedia, panggil `VisitHistory::recordVisit($user->id, $media->id)`.
6. **Controller & Routes (`routes/api.php` dalam middleware `auth:api`):**
   - `GET /api/visit-history` → `VisitHistoryController@index` (hanya milik user login, diurutkan `visited_at DESC`).
   - `DELETE /api/visit-history/{mediaId}` → `VisitHistoryController@destroy` (menghapus media tertentu hanya dari riwayat user login).

---

## 4. Rancangan Frontend (`/app` — `ApiClient/Index.tsx`)

1. **Detail Media Otomatis:**
   - Menambahkan tampilan/modal detail media ketika kartu media di Katalog diklik, yang memanggil `GET /api/media/{id}` (dengan Bearer token jika login) sehingga kunjungan tercatat otomatis tanpa tombol tambahan.
2. **Tab Riwayat Kunjungan:**
   - Menu tab **"Riwayat"** (tampil saat user login) yang memanggil `GET /api/visit-history`, menampilkan cover, judul, tipe media, waktu kunjungan terakhir, dan tombol **"Hapus"** (`DELETE /api/visit-history/{mediaId}`).

---

## 5. Rencana Pengujian (`tests/Feature/Api/VisitHistoryTest.php`)

1. Mengakses `GET /api/visit-history` tanpa token ditolak (`401`).
2. Membuka `GET /api/media/{id}` saat login otomatis mencatat riwayat kunjungan dengan timestamp backend.
3. Mengunjungi media yang sama berulang kali tidak membuat duplikasi dan memindahkannya ke posisi teratas (`visited_at` terbaru).
4. Urutan respons API `GET /api/visit-history` selalu dari terbaru ke terlama.
5. User hanya melihat dan hanya dapat menghapus riwayat miliknya sendiri (tidak bisa menghapus riwayat user lain).
6. Menghapus media yang tidak ada di riwayat mengembalikan `404`.
7. Halaman web detail `GET /media/{slug}` saat login juga otomatis mencatat kunjungan.
