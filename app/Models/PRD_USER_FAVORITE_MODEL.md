# PRD & Panduan Teknis Model: UserFavorite (`app/Models/UserFavorite.php`)

Dokumen ini adalah panduan spesifikasi teknis khusus untuk mengimplementasikan dan mengembangkan file **`app/Models/UserFavorite.php`**.

---

## 1. Identitas & Peran Model

* **File:** `app/Models/UserFavorite.php`
* **Tabel Database:** `user_favorites`
* **Peran Bisnis:**
  * **Perpustakaan Pribadi Pengguna (My Library):** Mengelola koleksi anime/manga yang disimpan pengguna.
  * **Pelacak Progres Menonton/Membaca:** Mencatat sampai episode atau chapter berapa pengguna terakhir menonton/membaca.
  * **Status Koleksi:** Mengatur status (`'watching'`, `'reading'`, `'completed'`, `'plan_to_read'`, `'dropped'`).

---

## 2. Struktur Kolom Database (`user_favorites`)

| Nama Kolom | Tipe Data | Keterangan |
| :--- | :--- | :--- |
| `id` | `BIGINT UNSIGNED` | Primary Key, Auto Increment |
| `user_id` | `BIGINT UNSIGNED` | Foreign Key ke tabel `users(id)` |
| `media_id` | `BIGINT UNSIGNED` | Foreign Key ke tabel `media(id)` |
| `status` | `ENUM` | Nilai: `'watching'`, `'reading'`, `'completed'`, `'plan_to_read'`, `'dropped'` |
| `current_progress` | `INT` | Angka episode/chapter terakhir (default: `0`) |
| `is_favorite` | `BOOLEAN` | Nilai boolean (default: `true`) |
| `created_at` | `TIMESTAMP` | Waktu pertama kali ditambahkan ke library |
| `updated_at` | `TIMESTAMP` | Waktu progres terakhir diperbarui |

*(Catatan: Pasangan `user_id` dan `media_id` memiliki batasan `UNIQUE` agar satu anime tidak bisa disimpan dobel oleh user yang sama).*

---

## 3. Spesifikasi Properti Model

### A. Mass Assignment (`$fillable`)
```php
protected $fillable = [
    'user_id',
    'media_id',
    'status',
    'current_progress',
    'is_favorite',
];
```

### B. Casting Tipe Data (`$casts`)
```php
protected $casts = [
    'current_progress' => 'integer',
    'is_favorite'      => 'boolean',
];
```

### C. Timestamps
Tabel ini memiliki `created_at` dan `updated_at`, jadi `$timestamps = true` (default bawaan Laravel).

---

## 4. Definisi Relasi Eloquent

```mermaid
erDiagram
    USER_FAVORITE }o--|| USER : "milik (belongsTo)"
    USER_FAVORITE }o--|| MEDIA : "menyimpan (belongsTo)"
```

### 1. Relasi ke Pengguna (`user`)
* **Jenis:** `belongsTo`
* **Model Tujuan:** `User::class`
* **Method:**
  ```php
  public function user()
  {
      return $this->belongsTo(User::class);
  }
  ```

### 2. Relasi ke Media (`media`)
* **Jenis:** `belongsTo`
* **Model Tujuan:** `Media::class`
* **Method:**
  ```php
  public function media()
  {
      return $this->belongsTo(Media::class);
  }
  ```

---

## 5. Contoh Skenario Penggunaan di Controller

### Kasus A: Menyimpan Bookmark / Update Progres Tonton
```php
// Tombol "+ Tambah ke Library" atau update episode terakhir
UserFavorite::updateOrCreate(
    [
        'user_id'  => Auth::id(),
        'media_id' => $mediaId,
    ],
    [
        'status'           => $request->status ?? 'watching',
        'current_progress' => $request->progress ?? 1,
        'is_favorite'      => true,
    ]
);
```

### Kasus B: Mengambil Daftar Anime yang Sedang Ditonton User
```php
$currentlyWatching = Auth::user()
    ->favorites()
    ->with('media')
    ->where('status', 'watching')
    ->get();
```

---

## 6. Checklist Pengerjaan Mandiri `UserFavorite.php`

- [ ] Daftarkan `$fillable` (`user_id`, `media_id`, `status`, `current_progress`, `is_favorite`).
- [ ] Daftarkan `$casts` (`'current_progress' => 'integer'`, `'is_favorite' => 'boolean'`).
- [ ] Buat relasi `user()` (`return $this->belongsTo(User::class);`).
- [ ] Buat relasi `media()` (`return $this->belongsTo(Media::class);`).
