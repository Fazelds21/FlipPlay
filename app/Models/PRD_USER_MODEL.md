# PRD & Panduan Teknis Model: User (`app/Models/User.php`)

Dokumen ini adalah panduan spesifikasi teknis khusus untuk mengimplementasikan dan mengembangkan file **`app/Models/User.php`**.

---

## 1. Identitas & Peran Model

* **File:** `app/Models/User.php`
* **Tabel Database:** `users`
* **Class Induk:** `Illuminate\Foundation\Auth\User as Authenticatable`
* **Peran Bisnis:**
  * Pusat identitas dan autentikasi pengguna (registrasi, login, session).
  * Pengatur hak akses (*Role-Based Access*): membedakan hak akses `'user'` biasa dan `'admin'`.
  * Pemilik data personal pengguna (koleksi bookmark library dan riwayat ulasan anime).

---

## 2. Struktur Kolom Database (`users`)

| Nama Kolom | Tipe Data | Keterangan |
| :--- | :--- | :--- |
| `id` | `BIGINT UNSIGNED` | Primary Key, Auto Increment |
| `username` | `VARCHAR(50)` | Unik, nama panggilan / handle pengguna |
| `email` | `VARCHAR(100)` | Unik, alamat email untuk login |
| `password` | `VARCHAR(255)` | Hash kata sandi terenkripsi (Bcrypt) |
| `avatar_url` | `VARCHAR(255)` | URL gambar foto profil (memiliki nilai default) |
| `role` | `ENUM('user', 'admin')` | Hak akses pengguna (default: `'user'`) |
| `created_at` | `TIMESTAMP` | Waktu akun didaftarkan |
| `updated_at` | `TIMESTAMP` | Waktu profil terakhir diubah |

---

## 3. Spesifikasi Properti Model

### A. Mass Assignment (`$fillable`)
Membuka kolom-kolom yang boleh diisi melalui form registrasi atau update profil:
* `'username'`
* `'email'`
* `'password'`
* `'avatar_url'`
* `'role'`

### B. Penyembunyian Data Sensitif (`$hidden`)
Kolom yang **dilarang ikut terkirim** saat model diubah menjadi JSON ke frontend (React) demi keamanan:
* `'password'`
* `'remember_token'`

### C. Casting Tipe Data (`$casts` / `casts()`)
* `'password' => 'hashed'`: Fitur modern Laravel yang otomatis meng-enkripsi string password menjadi hash bcrypt saat disimpan ke database.

### D. Timestamps
* `$timestamps = true` (Default Laravel, tidak perlu diubah karena tabel memiliki `created_at` dan `updated_at`).

---

## 4. Definisi Relasi Eloquent

```mermaid
erDiagram
    USER ||--o{ REVIEW : "menulis (hasMany)"
    USER ||--o{ USER_FAVORITE : "menyimpan (hasMany)"
```

### 1. Relasi ke Ulasan (`reviews`)
* **Jenis:** `hasMany` (Satu user bisa menulis banyak ulasan di berbagai anime).
* **Model Tujuan:** `Review::class`
* **Foreign Key:** `user_id` di tabel `reviews`.
* **Nama Method:** `reviews()`

### 2. Relasi ke Perpustakaan Favorit (`favorites`)
* **Jenis:** `hasMany` (Satu user bisa menandai banyak anime ke dalam daftar tonton / favorit).
* **Model Tujuan:** `UserFavorite::class`
* **Foreign Key:** `user_id` di tabel `user_favorites`.
* **Nama Method:** `favorites()` atau `userFavorites()`

---

## 5. Logika Bisnis & Helper Methods

Tambahkan method pembantu di dalam class `User` untuk mempermudah pengecekan hak akses di Controller atau Middleware:

```php
// Memeriksa apakah user adalah admin
public function isAdmin(): bool
{
    return $this->role === 'admin';
}
```

---

## 6. Contoh Skenario Penggunaan Nyata

### Kasus A: Registrasi User Baru
```php
$user = User::create([
    'username' => $request->username,
    'email'    => $request->email,
    'password' => $request->password, // Otomatis di-hash oleh casts
]);
```

### Kasus B: Mengambil Daftar Anime Favorit Milik User yang Sedang Login
```php
$myLibrary = Auth::user()->favorites()->with('media')->get();
```

---

## 7. Checklist Pengerjaan Mandiri `User.php`

- [ ] Pastikan class mewarisi `Authenticatable`.
- [ ] Atur `$fillable` memuat `username`, `email`, `password`, `avatar_url`, `role`.
- [ ] Atur `$hidden` memuat `password`, `remember_token`.
- [ ] Buat method relasi `reviews()` (`return $this->hasMany(Review::class);`).
- [ ] Buat method relasi `favorites()` (`return $this->hasMany(UserFavorite::class);`).
- [ ] Buat helper method `isAdmin(): bool`.
