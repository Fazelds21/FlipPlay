# FlipPlay — Platform Katalog & Creator Studio (Laravel REST API + React JWT Client)

**FlipPlay** adalah aplikasi web full-stack untuk manajemen katalog media hiburan (Anime, Manga, Light Novel, dan Drama) yang dilengkapi dengan autentikasi **JWT (JSON Web Token)**, otorisasi berbasis **Role (RBAC: `user`, `creator`, `admin`)**, **Creator Studio**, **File Upload** ke Public Storage, serta **Frontend Client** berbasis React & TypeScript yang terintegrasi langsung dengan REST API menggunakan `fetch`.

---

## Teknologi yang Digunakan

- **Backend:** Laravel 13, PHP 8.3+, MySQL
- **Autentikasi API:** JWT (`php-open-source-saver/jwt-auth`)
- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4
- **Dokumentasi & Pengujian:** OpenAPI 3.0 (Swagger UI), Postman Collection, Pest PHP

---

## Struktur Folder Penting

```text
├── app/
│   ├── Http/
│   │   ├── Controllers/Api/     # AuthController, MediaController, CreatorStudioController, MediaUploadController, UserCollectionController
│   │   ├── Middleware/          # EnsureUserHasRole (RBAC middleware 'role:...')
│   │   ├── Requests/Api/        # Form Request Validation (Register, Login, Store/Update Media, Upload Image)
│   │   └── Resources/           # API Resources (MediaResource, UserResource, GenreResource)
│   └── Models/                  # User (JWTSubject), Media, Genre, UserFavorite, Review
├── config/
│   ├── auth.php                 # Konfigurasi guard 'api' (driver: jwt)
│   ├── cors.php                 # Konfigurasi CORS (CORS_ALLOWED_ORIGINS)
│   └── jwt.php                  # Konfigurasi TTL & algoritma JWT
├── database/
│   ├── migrations/              # Skema tabel & relasi
│   └── seeders/                 # Data awal Genre, Media, & akun seeder (user, creator, admin)
├── docs/
│   ├── API.md                   # Dokumentasi lengkap endpoint API
│   ├── FlipPlay-Modul5.postman_collection.json
│   └── FlipPlay-Modul5.postman_environment.json
├── public/docs/openapi.yaml     # Spesifikasi OpenAPI 3.0 untuk Swagger UI (/api/docs)
├── resources/js/
│   ├── lib/api.ts               # Konfigurasi terpusat VITE_API_BASE_URL & helper fetch JWT
│   └── pages/ApiClient/         # Frontend JWT Client & Creator Studio (/app)
└── routes/
    ├── api.php                  # Seluruh endpoint REST API (/api/...)
    └── web.php                  # Route halaman web, Swagger (/api/docs), dan JWT Client (/app)
```

---

## Cara Instalasi

1. **Clone repository & masuk ke folder proyek:**
   ```bash
   git clone <url-repository-github>
   cd Demo
   ```

2. **Install dependency backend & frontend:**
   ```bash
   composer install
   npm install
   ```

3. **Salin file environment & atur kredensial:**
   ```bash
   cp .env.example .env
   ```
   Pastikan konfigurasi database (`DB_CONNECTION`, `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD`), `VITE_API_BASE_URL=http://localhost:8000/api`, dan `CORS_ALLOWED_ORIGINS` sudah sesuai.

4. **Generate Application Key & JWT Secret:**
   ```bash
   php artisan key:generate
   php artisan jwt:secret
   ```

5. **Jalankan migrasi, seeder, dan buat symlink storage:**
   ```bash
   php artisan migrate --seed
   php artisan storage:link
   ```

---

## Cara Menjalankan Aplikasi

Jalankan server backend Laravel dan bundler frontend Vite secara bersamaan:

```bash
# Terminal 1 — Backend Laravel API
php artisan serve

# Terminal 2 — Frontend Vite (atau jalankan npm run build untuk mode produksi)
npm run dev
```

Akses di browser:
- **FlipPlay JWT Client & Creator Studio:** `http://localhost:8000/app`
- **Swagger UI (Dokumentasi Interaktif):** `http://localhost:8000/api/docs`
- **Katalog Web Utama:** `http://localhost:8000`

### Akun Seeder untuk Pengujian

| Role | Email | Username | Password |
| :--- | :--- | :--- | :--- |
| `user` | `alex@example.com` | `alex_pratama` | `password123` |
| `creator` | `creator@flipplay.id` | `creator_flip` | `password123` |
| `admin` | `admin@flipplay.id` | `admin` | `password123` |

---

## Dokumentasi Endpoint API

Dokumentasi detail beserta contoh payload dan respons tersedia di [`docs/API.md`](docs/API.md), Swagger UI (`/api/docs`), serta file Postman Collection di [`docs/FlipPlay-Modul5.postman_collection.json`](docs/FlipPlay-Modul5.postman_collection.json).

| Method | Endpoint | Auth | Role | Deskripsi |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Tidak | Public | Registrasi akun baru (role default `user`) dan mengembalikan JWT |
| `POST` | `/api/auth/login` | Tidak | Public | Login dengan email/username dan mengembalikan JWT Bearer token |
| `POST` | `/api/auth/logout` | Ya (Bearer) | Semua | Menonaktifkan (*blacklist*) token JWT aktif |
| `GET` | `/api/me` | Ya (Bearer) | Semua | Menampilkan profil pengguna yang sedang login |
| `PUT/PATCH` | `/api/me` | Ya (Bearer) | Semua | Memperbarui profil dan mengunggah avatar |
| `POST` | `/api/creator/upgrade` | Ya (Bearer) | `user` | Menaikkan role `user` menjadi `creator` + menerbitkan token baru |
| `GET` | `/api/media` | Tidak | Public | Daftar media publik (search, filter tipe/status/genre, sort, paginasi) |
| `GET` | `/api/media/{media}` | Tidak | Public | Detail satu media publik beserta genre dan daftar kolektor |
| `GET` | `/api/meta/types` | Tidak | Public | Jumlah konten per tipe media |
| `GET` | `/api/genres` | Tidak | Public | Daftar seluruh genre |
| `GET` | `/api/users/{userId}/collection` | Ya (Bearer) | Pemilik / `admin` | Daftar koleksi media milik pengguna |
| `POST` | `/api/users/{userId}/collection` | Ya (Bearer) | Pemilik / `admin` | Menambahkan media ke koleksi pribadi pengguna |
| `DELETE` | `/api/users/{userId}/collection/{mediaId}` | Ya (Bearer) | Pemilik / `admin` | Menghapus media dari koleksi pengguna |
| `GET` | `/api/creator/studio/media` | Ya (Bearer) | `creator`, `admin` | Daftar konten milik creator (admin melihat semua) |
| `POST` | `/api/creator/studio/media` | Ya (Bearer) | `creator`, `admin` | Membuat konten baru + upload `cover_image`/`banner_image` (`FormData`) |
| `GET` | `/api/creator/studio/media/{id}` | Ya (Bearer) | `creator`, `admin` | Detail konten di Creator Studio |
| `PUT/PATCH` | `/api/creator/studio/media/{id}` | Ya (Bearer) | `creator`, `admin` | Mengubah konten (mendukung `_method=PATCH` + upload file via `FormData`) |
| `DELETE` | `/api/creator/studio/media/{id}` | Ya (Bearer) | `creator`, `admin` | Menghapus konten dari Creator Studio |
| `POST` | `/api/creator/studio/media/{id}/cover` | Ya (Bearer) | `creator`, `admin` | Upload gambar cover media ke `storage/app/public/media` |
| `POST` | `/api/creator/studio/media/{id}/banner` | Ya (Bearer) | `creator`, `admin` | Upload gambar banner media ke `storage/app/public/media` |
| `DELETE` | `/api/creator/studio/media/{id}/cover` | Ya (Bearer) | `creator`, `admin` | Menghapus gambar cover media |
| `DELETE` | `/api/creator/studio/media/{id}/banner` | Ya (Bearer) | `creator`, `admin` | Menghapus gambar banner media |
| `GET` | `/api/admin/users` | Ya (Bearer) | `admin` | Menampilkan daftar seluruh pengguna terdaftar |

---

## Deploy Readiness Checklist (Production)

- Set `APP_ENV=production` dan `APP_DEBUG=false` di environment server production.
- Generate `APP_KEY` (`php artisan key:generate --show`) dan `JWT_SECRET` baru khusus production.
- Jalankan `php artisan migrate --force` dan `php artisan storage:link` di server production (serta pasang Volume `/app/storage/app/public` pada Railway agar file upload bersifat persisten).
- Gunakan `LOG_CHANNEL=stderr` agar log aplikasi terbaca di dashboard platform hosting.
- Atur `CORS_ALLOWED_ORIGINS` dengan domain frontend production dan `VITE_API_BASE_URL` dengan URL backend production.
