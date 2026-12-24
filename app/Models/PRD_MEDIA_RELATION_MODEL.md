# PRD & Panduan Teknis Model: MediaRelation (`app/Models/MediaRelation.php`)

Dokumen ini adalah panduan spesifikasi teknis khusus untuk mengimplementasikan dan mengembangkan file **`app/Models/MediaRelation.php`**.

---

## 1. Identitas & Peran Model

* **File:** `app/Models/MediaRelation.php`
* **Tabel Database:** `media_relations`
* **Peran Bisnis:**
  * **Jantung Fitur Unggulan FlipPlay ("Watch to Read"):** Menghubungkan karya tontonan (Anime) dengan karya bacaan aslinya (Manga atau Light Novel).
  * Memberikan petunjuk jelas ke pengguna: *"Anime ini mengadaptasi chapter 1 sampai 27. Lanjutkan membaca manga mulai dari Chapter 28!"*
  * Menghubungkan karya prekuel, sekuel, cerita sampingan (*side story*), atau materi adaptasi.

---

## 2. Struktur Kolom Database (`media_relations`)

| Nama Kolom | Tipe Data | Keterangan |
| :--- | :--- | :--- |
| `id` | `BIGINT UNSIGNED` | Primary Key, Auto Increment |
| `source_media_id` | `BIGINT UNSIGNED` | Foreign Key ke tabel `media(id)` (media awal/anime) |
| `target_media_id` | `BIGINT UNSIGNED` | Foreign Key ke tabel `media(id)` (media tujuan/manga) |
| `relation_type` | `ENUM` | Nilai: `'source_material'`, `'adaptation'`, `'sequel'`, `'prequel'`, `'side_story'` |
| `continue_at_chapter` | `VARCHAR(100)` | Nullable, teks penunjuk bab (misal: `'Chapter 28'`) |
| `note` | `VARCHAR(255)` | Nullable, catatan khusus adaptasi bagi pembaca |
| `created_at` | `TIMESTAMP` | Waktu data relasi dicatat |

---

## 3. Spesifikasi Properti Model

### A. Mass Assignment (`$fillable`)
```php
protected $fillable = [
    'source_media_id',
    'target_media_id',
    'relation_type',
    'continue_at_chapter',
    'note',
];
```

### B. Timestamps
Tabel ini hanya memiliki kolom `created_at` (tanpa `updated_at`). Agar Laravel tidak mencari `updated_at`, matikan timestamps bawaan:
```php
public $timestamps = false;
```

---

## 4. Definisi Relasi Eloquent

Model ini bertindak sebagai jembatan dua arah antara media sumber dan media tujuan:

```mermaid
erDiagram
    MEDIA ||--o{ MEDIA_RELATION : "source (source_media_id)"
    MEDIA ||--o{ MEDIA_RELATION : "target (target_media_id)"
```

### 1. Relasi ke Media Sumber (`sourceMedia`)
* **Jenis:** `belongsTo`
* **Model Tujuan:** `Media::class`
* **Foreign Key:** `'source_media_id'`
* **Method:**
  ```php
  public function sourceMedia()
  {
      return $this->belongsTo(Media::class, 'source_media_id');
  }
  ```

### 2. Relasi ke Media Target / Sambungan (`targetMedia`)
* **Jenis:** `belongsTo`
* **Model Tujuan:** `Media::class`
* **Foreign Key:** `'target_media_id'`
* **Method:**
  ```php
  public function targetMedia()
  {
      return $this->belongsTo(Media::class, 'target_media_id');
  }
  ```

---

## 5. Contoh Skenario Penggunaan di Controller / Tampilan React

```php
// Mengambil petunjuk sambungan komik ketika penonton selesai menonton anime
$continueReading = MediaRelation::with('targetMedia')
    ->where('source_media_id', $animeId)
    ->where('relation_type', 'source_material')
    ->first();

// Hasilnya di React:
// "Lanjutkan membaca manga After Rain di Chapter 28!"
```

---

## 6. Checklist Pengerjaan Mandiri `MediaRelation.php`

- [ ] Daftarkan `$fillable` lengkap (`source_media_id`, `target_media_id`, `relation_type`, `continue_at_chapter`, `note`).
- [ ] Atur `public $timestamps = false;`.
- [ ] Buat method relasi `sourceMedia()` (`belongsTo(Media::class, 'source_media_id')`).
- [ ] Buat method relasi `targetMedia()` (`belongsTo(Media::class, 'target_media_id')`).
