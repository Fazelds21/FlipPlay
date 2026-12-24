# PRD & Panduan Teknis Model: Genre (`app/Models/Genre.php`)

Dokumen ini adalah panduan spesifikasi teknis khusus untuk mengimplementasikan dan mengembangkan file **`app/Models/Genre.php`**.

---

## 1. Identitas & Peran Model

* **File:** `app/Models/Genre.php`
* **Tabel Database:** `genres`
* **Peran Bisnis:**
  * Master data kategori (Action, Romance, Sci-Fi, Fantasy, dll.).
  * Dasar pengelompokan (*taxonomy*) dan filter pencarian anime/manga pada katalog FlipPlay.

---

## 2. Struktur Kolom Database (`genres`)

| Nama Kolom | Tipe Data | Keterangan |
| :--- | :--- | :--- |
| `id` | `BIGINT UNSIGNED` | Primary Key, Auto Increment |
| `name` | `VARCHAR(50)` | Unik, nama genre resmi (contoh: `'Action'`, `'Slice of Life'`) |
| `slug` | `VARCHAR(50)` | Unik, URL slug (contoh: `'action'`, `'slice-of-life'`) |

*(Catatan: Tabel ini tidak memiliki kolom `created_at` dan `updated_at`).*

---

## 3. Spesifikasi Properti Model

### A. Mass Assignment (`$fillable`)
```php
protected $fillable = [
    'name',
    'slug',
];
```

### B. Menonaktifkan Timestamps (`$timestamps`)
Karena tabel `genres` tidak memiliki kolom waktu `created_at` dan `updated_at`, baris ini **wajib** ditambahkan agar Laravel tidak melempar error *Unknown column 'updated_at'*:
```php
public $timestamps = false;
```

---

## 4. Definisi Relasi Eloquent

```mermaid
erDiagram
    GENRE }|--|{ MEDIA : "dimiliki banyak anime/manga (belongsToMany via media_genres)"
```

### Relasi ke Media (`media`)
* **Jenis:** `belongsToMany`
* **Model Tujuan:** `Media::class`
* **Tabel Pivot:** `'media_genres'`
* **Method:**
  ```php
  public function media()
  {
      return $this->belongsToMany(Media::class, 'media_genres');
  }
  ```

---

## 5. Contoh Skenario Penggunaan di Controller

### Kasus A: Mengambil Daftar Semua Genre untuk Dropdown / Pill Filter di Navbar
```php
$allGenres = Genre::orderBy('name')->get();
```

### Kasus B: Mengambil Seluruh Anime Berdasarkan Genre Tertentu
```php
// Mencari anime dengan genre 'fantasy'
$fantasyAnime = Genre::where('slug', 'fantasy')
    ->firstOrFail()
    ->media()
    ->paginate(12);
```

---

## 6. Checklist Pengerjaan Mandiri `Genre.php`

- [ ] Pastikan `$fillable` berisi `['name', 'slug']`.
- [ ] Tambahkan properti `public $timestamps = false;`.
- [ ] Buat method relasi `media()` menggunakan `belongsToMany(Media::class, 'media_genres')`.
