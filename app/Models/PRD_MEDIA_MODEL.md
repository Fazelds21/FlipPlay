# PRD & Panduan Teknis Model: Media (`app/Models/Media.php`)

Dokumen ini adalah panduan spesifikasi teknis khusus untuk mengimplementasikan dan mengembangkan file **`app/Models/Media.php`**.

---

## 1. Identitas & Peran Model

* **File:** `app/Models/Media.php`
* **Tabel Database:** `media`
* **Peran Bisnis:**
  * Jantung utama aplikasi FlipPlay: merepresentasikan seluruh item konten (Anime, Manga, Drama Asia, dan Light Novel).
  * Menyimpan metadata penayangan: sinopsis, gambar poster/banner, total episode/bab, rating penonton, dan tahun rilis.
  * Titik temu seluruh relasi: genre, ulasan penonton, bookmark pengguna, dan sambungan adaptasi cerita.

---

## 2. Struktur Kolom Database (`media`)

| Nama Kolom | Tipe Data | Keterangan |
| :--- | :--- | :--- |
| `id` | `BIGINT UNSIGNED` | Primary Key, Auto Increment |
| `external_id` | `VARCHAR(50)` | Nullable, ID referensi API (misal: `'anilist-16498'`) |
| `title` | `VARCHAR(255)` | Judul utama media |
| `original_title`| `VARCHAR(255)` | Nullable, judul asli Jepang / Romaji |
| `slug` | `VARCHAR(255)` | Unik, URL slug yang bersih untuk tautan web |
| `type` | `ENUM` | Nilai: `'anime'`, `'manga'`, `'drama'`, `'lightnovel'` |
| `status` | `ENUM` | Nilai: `'ongoing'`, `'completed'`, `'upcoming'` |
| `synopsis` | `TEXT` | Nullable, ringkasan sinopsis cerita |
| `cover_image` | `VARCHAR(500)` | Nullable, URL poster gambar tegak (*portrait*) |
| `banner_image` | `VARCHAR(500)` | Nullable, URL poster mendatar (*landscape*) |
| `episodes` | `INT` | Nullable, jumlah episode (terisi jika anime/drama) |
| `chapters` | `INT` | Nullable, jumlah bab (terisi jika manga/novel) |
| `volumes` | `INT` | Nullable, jumlah jilid buku |
| `rating_score` | `DECIMAL(3, 2)` | Nilai skor ulasan (skala 0.00 sampai 5.00) |
| `release_year` | `INT` | Nullable, tahun pertama kali dirilis |
| `created_at` | `TIMESTAMP` | Waktu data dibuat |
| `updated_at` | `TIMESTAMP` | Waktu data diperbarui |

---

## 3. Spesifikasi Properti Model

### A. Mass Assignment (`$fillable`)
Seluruh kolom metadata konten wajib didaftarkan agar bisa diisi secara otomatis dari API atau form admin:
```php
protected $fillable = [
    'external_id',
    'title',
    'original_title',
    'slug',
    'type',
    'status',
    'synopsis',
    'cover_image',
    'banner_image',
    'episodes',
    'chapters',
    'volumes',
    'rating_score',
    'release_year',
];
```

### B. Casting Tipe Data (`$casts`)
Memastikan nilai angka dan desimal tidak terkonversi menjadi teks string saat dikirim ke frontend React:
```php
protected $casts = [
    'rating_score' => 'float',
    'episodes'     => 'integer',
    'chapters'     => 'integer',
    'volumes'      => 'integer',
    'release_year' => 'integer',
];
```

---

## 4. Definisi Relasi Eloquent

```mermaid
erDiagram
    MEDIA }|--|{ GENRE : "memiliki genre (belongsToMany via media_genres)"
    MEDIA ||--o{ REVIEW : "memiliki ulasan (hasMany)"
    MEDIA ||--o{ USER_FAVORITE : "disimpan user (hasMany)"
    MEDIA ||--o{ MEDIA_RELATION : "memiliki sambungan (hasMany)"
```

### 1. Relasi ke Genre (`genres`)
* **Jenis:** `belongsToMany`
* **Model Tujuan:** `Genre::class`
* **Tabel Pivot:** `'media_genres'`
* **Method:**
  ```php
  public function genres()
  {
      return $this->belongsToMany(Genre::class, 'media_genres');
  }
  ```

### 2. Relasi ke Ulasan (`reviews`)
* **Jenis:** `hasMany`
* **Model Tujuan:** `Review::class`
* **Foreign Key:** `media_id` (otomatis terbaca oleh Laravel)
* **Method:**
  ```php
  public function reviews()
  {
      return $this->hasMany(Review::class);
  }
  ```

### 3. Relasi ke Bookmark Favorit (`favorites`)
* **Jenis:** `hasMany`
* **Model Tujuan:** `UserFavorite::class`
* **Method:**
  ```php
  public function favorites()
  {
      return $this->hasMany(UserFavorite::class);
  }
  ```

### 4. Relasi Sambungan Adaptasi ("Watch to Read")
* **Jenis:** `hasMany`
* **Model Tujuan:** `MediaRelation::class`
* **Foreign Key:** `'source_media_id'` *(Wajib ditulis karena nama kolomnya bukan `media_id`)*
* **Method:**
  ```php
  public function relations()
  {
      return $this->hasMany(MediaRelation::class, 'source_media_id');
  }
  ```

---

## 5. Fitur Filter Cepat (Query Scopes)

Tambahkan method scopes untuk mempermudah penarikan data di Controller:

```php
// Filter berdasarkan jenis media: Media::type('anime')->get()
public function scopeType($query, $type)
{
    return $query->where('type', $type);
}

// Fitur pencarian judul: Media::search('Titan')->get()
public function scopeSearch($query, $search)
{
    return $query->where('title', 'like', "%{$search}%")
                 ->orWhere('original_title', 'like', "%{$search}%");
}
```

---

## 6. Contoh Skenario Penggunaan di Controller

```php
// Mengambil 12 anime terpopuler beserta genrenya untuk halaman beranda
$popularAnime = Media::with('genres')
    ->type('anime')
    ->orderByDesc('rating_score')
    ->paginate(12);

// Mengambil halaman detail anime lengkap dengan ulasan penonton dan sambungan manga
$animeDetail = Media::with(['genres', 'reviews.user', 'relations.targetMedia'])
    ->where('slug', $slug)
    ->firstOrFail();
```

---

## 7. Checklist Pengerjaan Mandiri `Media.php`

- [ ] Pastikan daftar `$fillable` lengkap memuat 14 kolom konten.
- [ ] Daftarkan properti `$casts` untuk `rating_score`, `episodes`, `chapters`, dll.
- [ ] Buat relasi `genres()` menggunakan `belongsToMany(Genre::class, 'media_genres')`.
- [ ] Buat relasi `reviews()` menggunakan `hasMany(Review::class)`.
- [ ] Buat relasi `favorites()` menggunakan `hasMany(UserFavorite::class)`.
- [ ] Buat relasi `relations()` menggunakan `hasMany(MediaRelation::class, 'source_media_id')`.
- [ ] (Opsional) Tambahkan scope `scopeType` dan `scopeSearch`.
