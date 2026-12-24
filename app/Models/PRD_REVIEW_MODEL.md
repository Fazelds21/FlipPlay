# PRD & Panduan Teknis Model: Review (`app/Models/Review.php`)

Dokumen ini adalah panduan spesifikasi teknis khusus untuk mengimplementasikan dan mengembangkan file **`app/Models/Review.php`**.

---

## 1. Identitas & Peran Model

* **File:** `app/Models/Review.php`
* **Tabel Database:** `reviews`
* **Peran Bisnis:**
  * Menyimpan ulasan komunitas penonton (ulasan teks dan skor bintang 0.0 - 5.0).
  * Menjadi dasar perhitungan rating rata-rata suatu anime/manga.
  * Menghubungkan identitas pemberi ulasan (`user_id`) dengan media yang diulas (`media_id`).

---

## 2. Struktur Kolom Database (`reviews`)

| Nama Kolom | Tipe Data | Keterangan |
| :--- | :--- | :--- |
| `id` | `BIGINT UNSIGNED` | Primary Key, Auto Increment |
| `user_id` | `BIGINT UNSIGNED` | Foreign Key ke tabel `users(id)` (penulis ulasan) |
| `media_id` | `BIGINT UNSIGNED` | Foreign Key ke tabel `media(id)` (anime yang diulas) |
| `rating` | `DECIMAL(2, 1)` | Skor bintang penonton (misal: `4.5`, `5.0`) |
| `comment` | `TEXT` | Teks ulasan penonton |
| `created_at` | `TIMESTAMP` | Waktu ulasan dikirim |

---

## 3. Spesifikasi Properti Model

### A. Mass Assignment (`$fillable`)
```php
protected $fillable = [
    'user_id',
    'media_id',
    'rating',
    'comment',
];
```

### B. Casting Tipe Data (`$casts`)
```php
protected $casts = [
    'rating' => 'float',
];
```

### C. Timestamps
Tabel `reviews` hanya memiliki kolom `created_at`. Matikan timestamps ganda:
```php
public $timestamps = false;
```

---

## 4. Definisi Relasi Eloquent

```mermaid
erDiagram
    REVIEW }o--|| USER : "ditulis oleh (belongsTo)"
    REVIEW }o--|| MEDIA : "mengulas (belongsTo)"
```

### 1. Relasi ke Pengguna (`user`)
* **Jenis:** `belongsTo`
* **Model Tujuan:** `User::class`
* **Foreign Key:** `user_id`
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
* **Foreign Key:** `media_id`
* **Method:**
  ```php
  public function media()
  {
      return $this->belongsTo(Media::class);
  }
  ```

---

## 5. Contoh Skenario Penggunaan di Controller

### Kasus A: Menyimpan Review Baru dari Form React
```php
public function store(Request $request, $mediaId)
{
    $validated = $request->validate([
        'rating'  => ['required', 'numeric', 'min:1', 'max:5'],
        'comment' => ['required', 'string', 'min:5'],
    ]);

    Review::create([
        'user_id'  => Auth::id(),
        'media_id' => $mediaId,
        'rating'   => $validated['rating'],
        'comment'  => $validated['comment'],
    ]);

    return back()->with('success', 'Ulasanmu berhasil dipublikasikan!');
}
```

---

## 6. Checklist Pengerjaan Mandiri `Review.php`

- [ ] Daftarkan `$fillable` (`user_id`, `media_id`, `rating`, `comment`).
- [ ] Daftarkan `$casts` (`'rating' => 'float'`).
- [ ] Atur `public $timestamps = false;`.
- [ ] Buat relasi `user()` (`return $this->belongsTo(User::class);`).
- [ ] Buat relasi `media()` (`return $this->belongsTo(Media::class);`).
