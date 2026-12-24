# Product Requirements Document (PRD) & Panduan Teknis Model Eloquent FlipPlay

Dokumen ini disusun sebagai acuan kerja, spesifikasi teknis, dan standar implementasi untuk seluruh file Model di dalam folder `app/Models/` pada proyek **FlipPlay**.

---

## 1. Peta Relasi Antar Model (Entity Relationship Overview)

Diagram berikut menggambarkan bagaimana ketujuh model di FlipPlay saling terhubung satu sama lain:

```mermaid
erDiagram
    USERS ||--o{ REVIEWS : "menulis"
    USERS ||--o{ USER_FAVORITES : "memfavoritkan / bookmark"
    MEDIA ||--o{ REVIEWS : "menerima ulasan"
    MEDIA ||--o{ USER_FAVORITES : "disimpan di perpustakaan"
    MEDIA ||--o{ MEDIA_RELATIONS : "memiliki sambungan adaptasi (source/target)"
    MEDIA }|--|{ GENRES : "memiliki genre (via media_genres)"
    CONTACT_MESSAGES {
        int id
        string name
        string email
        enum subject
        text message
        enum status
    }
```

---

## 2. Spesifikasi Detail Masing-Masing Model

---

### A. Model: `User.php`
* **Tabel Terkait:** `users`
* **Peran Sistem:** Mengelola akun pengguna (identitas, autentikasi sesi, peran/role, serta kepemilikan data review & bookmark).

#### 1. Atribut & Properti
* **`$fillable`:**
  * `'username'`
  * `'email'`
  * `'password'`
  * `'avatar_url'`
  * `'role'` (Nilai: `'user'`, `'admin'`)
* **`$hidden`:**
  * `'password'`
  * `'remember_token'`
* **`$casts`:**
  * `'password' => 'hashed'` (Laravel otomatis melakukan hash saat diisi)
* **`$timestamps`:** `true` (Tabel memiliki kolom `created_at` & `updated_at`)

#### 2. Definisi Relasi
| Nama Method | Jenis Relasi | Model Tujuan | Foreign Key | Keterangan |
| :--- | :--- | :--- | :--- | :--- |
| `reviews()` | `hasMany` | `Review::class` | `user_id` | Satu user bisa menulis banyak ulasan. |
| `favorites()` | `hasMany` | `UserFavorite::class` | `user_id` | Satu user bisa memiliki banyak bookmark di library. |

#### 3. Helper Method / Logika Bisnis
* `isAdmin(): bool`: Memeriksa apakah user memiliki peran admin (`return $this->role === 'admin';`).

#### 4. Contoh Penggunaan di Controller
```php
// Mengetahui daftar anime favorit user yang sedang login
$myFavorites = Auth::user()->favorites()->with('media')->get();
```

---

### B. Model: `Media.php`
* **Tabel Terkait:** `media`
* **Peran Sistem:** Inti katalog FlipPlay (Anime, Manga, Drama, Light Novel), memuat data sinopsis, rating, cover, dan volume/episode.

#### 1. Atribut & Properti
* **`$fillable`:**
  * `'external_id'` (ID AniList, misal: `'anilist-16498'`)
  * `'title'`
  * `'original_title'`
  * `'slug'`
  * `'type'` (`'anime'`, `'manga'`, `'drama'`, `'lightnovel'`)
  * `'status'` (`'ongoing'`, `'completed'`, `'upcoming'`)
  * `'synopsis'`
  * `'cover_image'`
  * `'banner_image'`
  * `'episodes'`
  * `'chapters'`
  * `'volumes'`
  * `'rating_score'`
  * `'release_year'`
* **`$casts`:**
  * `'rating_score' => 'float'`
  * `'episodes' => 'integer'`
  * `'chapters' => 'integer'`
  * `'volumes' => 'integer'`
  * `'release_year' => 'integer'`
* **`$timestamps`:** `true`

#### 2. Definisi Relasi
| Nama Method | Jenis Relasi | Model Tujuan | Foreign Key / Pivot | Keterangan |
| :--- | :--- | :--- | :--- | :--- |
| `genres()` | `belongsToMany` | `Genre::class` | `'media_genres'` | Menghubungkan anime/manga ke genrenya. |
| `reviews()` | `hasMany` | `Review::class` | `media_id` | Mengambil seluruh ulasan penonton untuk media ini. |
| `favorites()` | `hasMany` | `UserFavorite::class` | `media_id` | Mengambil user yang memfavoritkan media ini. |
| `relations()` | `hasMany` | `MediaRelation::class` | `source_media_id` | Mengambil sambungan adaptasi ("Watch to Read"). |

#### 3. Query Scopes (Fitur Filter Cepat)
* `scopeAnime($query)`: Memfilter hanya yang bertipe `'anime'`.
* `scopeManga($query)`: Memfilter hanya yang bertipe `'manga'`.
* `scopeSearch($query, $search)`: Mencari berdasarkan judul anime (`WHERE title LIKE %...%`).

#### 4. Contoh Penggunaan di Controller
```php
// Mengambil detail anime lengkap dengan genre, review, dan sambungan komiknya
$anime = Media::with(['genres', 'reviews.user', 'relations.targetMedia'])->findOrFail($id);
```

---

### C. Model: `Genre.php`
* **Tabel Terkait:** `genres`
* **Peran Sistem:** Master data kategori genre (Action, Romance, Sci-Fi) untuk filtering katalog.

#### 1. Atribut & Properti
* **`$fillable`:**
  * `'name'`
  * `'slug'`
* **`$timestamps`:** `false` (Tabel `genres` tidak memiliki kolom `created_at` & `updated_at`).

#### 2. Definisi Relasi
| Nama Method | Jenis Relasi | Model Tujuan | Foreign Key / Pivot | Keterangan |
| :--- | :--- | :--- | :--- | :--- |
| `media()` | `belongsToMany` | `Media::class` | `'media_genres'` | Mengambil semua anime/manga yang memiliki genre ini. |

#### 3. Contoh Penggunaan di Controller
```php
// Mengambil semua anime yang tergolong dalam genre 'Romance'
$romanceMedia = Genre::where('slug', 'romance')->first()->media()->paginate(12);
```

---

### D. Model: `MediaRelation.php`
* **Tabel Terkait:** `media_relations`
* **Peran Sistem:** Jantung fitur unggulan FlipPlay (**"Watch to Read"**). Menghubungkan adaptasi dari anime ke manga/novel (misal: "Anime After Rain tamat di Chapter 27, lanjutkan membaca manga mulai Chapter 28").

#### 1. Atribut & Properti
* **`$fillable`:**
  * `'source_media_id'` (Media asal, misal: Anime)
  * `'target_media_id'` (Media tujuan, misal: Manga)
  * `'relation_type'` (`'source_material'`, `'adaptation'`, `'sequel'`, `'prequel'`, `'side_story'`)
  * `'continue_at_chapter'` (Teks penunjuk bab, contoh: `'Chapter 28'`)
  * `'note'` (Catatan khusus adaptasi)
* **`$timestamps`:** `false` (Hanya memiliki kolom tunggal `created_at`).

#### 2. Definisi Relasi
| Nama Method | Jenis Relasi | Model Tujuan | Foreign Key | Keterangan |
| :--- | :--- | :--- | :--- | :--- |
| `sourceMedia()` | `belongsTo` | `Media::class` | `source_media_id` | Media asal yang ditonton/dibaca pengguna. |
| `targetMedia()` | `belongsTo` | `Media::class` | `target_media_id` | Media lanjutan yang direkomendasikan sistem. |

#### 3. Contoh Penggunaan di Controller
```php
// Menampilkan rekomendasi bacaan komik saat user selesai nonton anime
$adaptation = MediaRelation::with('targetMedia')
    ->where('source_media_id', $animeId)
    ->first();
```

---

### E. Model: `Review.php`
* **Tabel Terkait:** `reviews`
* **Peran Sistem:** Menampung rating bintang (0.0 - 5.0) dan komentar ulasan dari pengguna untuk media tertentu.

#### 1. Atribut & Properti
* **`$fillable`:**
  * `'user_id'`
  * `'media_id'`
  * `'rating'`
  * `'comment'`
* **`$casts`:**
  * `'rating' => 'float'`
* **`$timestamps`:** `false` (Hanya memiliki kolom tunggal `created_at`).

#### 2. Definisi Relasi
| Nama Method | Jenis Relasi | Model Tujuan | Foreign Key | Keterangan |
| :--- | :--- | :--- | :--- | :--- |
| `user()` | `belongsTo` | `User::class` | `user_id` | Mengambil data pengguna yang menulis review. |
| `media()` | `belongsTo` | `Media::class` | `media_id` | Mengambil data anime/manga yang di-review. |

#### 3. Contoh Penggunaan di Controller
```php
// Menyimpan ulasan baru dari user yang sedang login
$media->reviews()->create([
    'user_id' => Auth::id(),
    'rating'  => $request->rating,
    'comment' => $request->comment,
]);
```

---

### F. Model: `UserFavorite.php`
* **Tabel Terkait:** `user_favorites`
* **Peran Sistem:** Mengelola perpustakaan pribadi user (Bookmark, status baca/tonton, progres bab/episode, dan status favorit).

#### 1. Atribut & Properti
* **`$fillable`:**
  * `'user_id'`
  * `'media_id'`
  * `'status'` (`'watching'`, `'reading'`, `'completed'`, `'plan_to_read'`, `'dropped'`)
  * `'current_progress'` (Angka episode/bab terakhir yang ditonton/dibaca)
  * `'is_favorite'`
* **`$casts`:**
  * `'current_progress' => 'integer'`
  * `'is_favorite' => 'boolean'`
* **`$timestamps`:** `true`

#### 2. Definisi Relasi
| Nama Method | Jenis Relasi | Model Tujuan | Foreign Key | Keterangan |
| :--- | :--- | :--- | :--- | :--- |
| `user()` | `belongsTo` | `User::class` | `user_id` | Akun pemilik bookmark ini. |
| `media()` | `belongsTo` | `Media::class` | `media_id` | Data anime/manga yang disimpan. |

#### 3. Contoh Penggunaan di Controller
```php
// Menandai anime sebagai 'watching' dengan progres episode 5
UserFavorite::updateOrCreate(
    ['user_id' => Auth::id(), 'media_id' => $mediaId],
    ['status' => 'watching', 'current_progress' => 5]
);
```

---

### G. Model: `ContactMessage.php`
* **Tabel Terkait:** `contact_messages`
* **Peran Sistem:** Menampung formulir pesan kontak/aspirasi/saran dari pengunjung landing page ke admin FlipPlay.

#### 1. Atribut & Properti
* **`$fillable`:**
  * `'name'`
  * `'email'`
  * `'subject'` (`'umum'`, `'rekomendasi'`, `'kendala'`, `'kerjasama'`)
  * `'message'`
  * `'status'` (`'unread'`, `'read'`, `'responded'`)
* **`$timestamps`:** `false` (Hanya memiliki kolom tunggal `created_at`).

#### 2. Definisi Relasi
* Model ini berdiri sendiri (*standalone*), **tidak memiliki Foreign Key** ke tabel lain.

#### 3. Contoh Penggunaan di Controller
```php
// Menerima form kontak dari pengunjung
ContactMessage::create($request->validated());
```

---

## 3. Checklist Pengerjaan Mandiri

Gunakan daftar centang berikut saat kamu membuka dan mengerjakan file masing-masing model:

- [ ] **`Genre.php`**: Pastikan ada `$fillable`, `public $timestamps = false;`, dan relasi `media()`.
- [ ] **`Media.php`**: Pastikan ada `$fillable`, `$casts`, dan relasi `genres()`, `reviews()`, `favorites()`, `relations()`.
- [ ] **`User.php`**: Pastikan `$fillable` sudah disesuaikan (`username`, `email`, `password`, `avatar_url`, `role`) serta relasi `reviews()` dan `favorites()`.
- [ ] **`Review.php`**: Tambahkan `$fillable`, `$casts`, `public $timestamps = false;`, serta relasi `user()` dan `media()`.
- [ ] **`UserFavorite.php`**: Tambahkan `$fillable`, `$casts`, serta relasi `user()` dan `media()`.
- [ ] **`MediaRelation.php`**: Tambahkan `$fillable`, `public $timestamps = false;`, serta relasi `sourceMedia()` dan `targetMedia()`.
- [ ] **`ContactMessage.php`**: Tambahkan `$fillable` dan `public $timestamps = false;`.
