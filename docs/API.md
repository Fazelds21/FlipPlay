# FlipPlay API — Dokumentasi Modul 5

Base URL: `http://localhost:8000`

Autentikasi: **JWT Bearer Token**
```
Authorization: Bearer <access_token>
```

> Semua endpoint API menerima & mengembalikan `application/json`. Tambahkan header `Accept: application/json`.

---

## Daftar Isi
1. [Ringkasan Endpoint](#1-ringkasan-endpoint)
2. [Autentikasi (JWT)](#2-autentikasi-jwt)
3. [Public Routes](#3-public-routes)
4. [Protected Routes](#4-protected-routes)
5. [Role-Based Access (RBAC)](#5-role-based-access-rbac)
6. [Creator Studio (CRUD)](#6-creator-studio-crud)
7. [File Upload](#7-file-upload)
8. [CORS](#8-cors)
9. [Akun Seeder untuk Pengujian](#9-akun-seeder-untuk-pengujian)
10. [Pengujian dengan Postman](#10-pengujian-dengan-postman)

---

## 1. Ringkasan Endpoint

| Method | Endpoint | Akses | Keterangan |
|---|---|---|---|
| POST | `/api/auth/register` | Public | Registrasi (role default `user`) |
| POST | `/api/auth/login` | Public | Login email/username → token |
| POST | `/api/auth/logout` | Auth | Blacklist token |
| GET | `/api/me` | Auth | Profil user login |
| PUT/PATCH | `/api/me` | Auth | Update profil + avatar |
| POST | `/api/creator/upgrade` | Auth | Naikkan `user` → `creator` |
| GET | `/api/media` | Public | Katalog (search/filter/sort) |
| GET | `/api/media/{id}` | Public | Detail media |
| GET | `/api/meta/types` | Public | Jumlah media per tipe |
| GET | `/api/genres` | Public | Daftar genre |
| GET | `/api/users/{userId}/collection` | Auth (pemilik) | Koleksi media |
| POST | `/api/users/{userId}/collection` | Auth (pemilik) | Tambah ke koleksi |
| DELETE | `/api/users/{userId}/collection/{mediaId}` | Auth (pemilik) | Hapus dari koleksi |
| GET | `/api/creator/studio/media` | `creator`,`admin` | List konten |
| POST | `/api/creator/studio/media` | `creator`,`admin` | Buat konten (+upload) |
| GET | `/api/creator/studio/media/{id}` | `creator`,`admin` | Detail konten |
| PUT/PATCH | `/api/creator/studio/media/{id}` | `creator`,`admin` | Update konten |
| DELETE | `/api/creator/studio/media/{id}` | `creator`,`admin` | Hapus konten |
| POST | `/api/creator/studio/media/{id}/cover` | `creator`,`admin` | Upload cover |
| POST | `/api/creator/studio/media/{id}/banner` | `creator`,`admin` | Upload banner |
| DELETE | `/api/creator/studio/media/{id}/cover` | `creator`,`admin` | Hapus cover |
| DELETE | `/api/creator/studio/media/{id}/banner` | `creator`,`admin` | Hapus banner |
| GET | `/api/admin/users` | `admin` | List semua user |

---

## 2. Autentikasi (JWT)

### POST `/api/auth/register`
```json
{
  "username": "newuser",
  "email": "newuser@example.com",
  "password": "password123",
  "password_confirmation": "password123"
}
```
**201 Created**
```json
{
  "success": true,
  "message": "Registrasi berhasil.",
  "data": { "id": 5, "username": "newuser", "email": "newuser@example.com", "role": "user", ... },
  "authorization": { "access_token": "eyJ0eXAi...", "token_type": "bearer", "expires_in": 3600 }
}
```

### POST `/api/auth/login`
Login memakai **email ATAU username**:
```json
{ "login": "creator@flipplay.id", "password": "password123" }
```
**200 OK** → sama seperti register (berisi `authorization.access_token`).
**401** bila kredensial salah.

### GET `/api/me` 🔒
Header: `Authorization: Bearer <token>`
**200 OK**
```json
{ "success": true, "data": { "id": 4, "username": "creator_flip", "role": "creator", "can_access_creator_studio": true, ... } }
```
**401** bila token tidak ada/invalid/expired.

### POST `/api/auth/logout` 🔒
Token di-**blacklist**; request berikutnya dengan token sama → **401**.

---

## 3. Public Routes

### GET `/api/media`
Query: `search`, `type` (`anime|manga|lightnovel|drama`), `status`, `genre`, `sort` (`newest|rating|oldest|title`), `per_page`.

### GET `/api/media/{id}`
Detail media (termasuk `cover_url`, `banner_url`, `genres`).

### GET `/api/meta/types`
```json
{ "success": true, "data": [
  { "key": "all", "label": "Semua Media", "total": 175 },
  { "key": "anime", "label": "Anime", "total": 75 },
  { "key": "manga", "label": "Manga", "total": 50 },
  { "key": "lightnovel", "label": "Light Novel", "total": 50 },
  { "key": "drama", "label": "Drama", "total": 0 }
] }
```

### GET `/api/genres`
Daftar genre `{id, name, slug}`.

---

## 4. Protected Routes

Semua butuh `Authorization: Bearer <token>`.

### Koleksi Media
- `GET /api/users/{userId}/collection` — hanya pemilik (atau admin).
- `POST /api/users/{userId}/collection`
  ```json
  { "media_id": 1, "status": "watching", "current_progress": 3 }
  ```
- `DELETE /api/users/{userId}/collection/{mediaId}`

Akses ke koleksi user lain → **403**.

---

## 5. Role-Based Access (RBAC)

Role: **`user`**, **`creator`**, **`admin`** (admin = super-role).

| Resource | user | creator | admin |
|---|:---:|:---:|:---:|
| Public (katalog, auth) | ✅ | ✅ | ✅ |
| `/api/me`, koleksi sendiri | ✅ | ✅ | ✅ |
| Creator Studio (`/api/creator/studio/*`) | ❌ 403 | ✅ | ✅ |
| Admin (`/api/admin/*`) | ❌ 403 | ❌ 403 | ✅ |

- Tanpa token → **401**
- Token valid tapi role tidak sesuai → **403**
  ```json
  { "success": false, "message": "Forbidden. Role \"user\" tidak memiliki akses ke resource ini.", "required_roles": ["creator","admin"] }
  ```

### Menaikkan role
`POST /api/creator/upgrade` (dengan token user) → role menjadi `creator` + token baru diterbitkan.

---

## 6. Creator Studio (CRUD)

Wajib role `creator`/`admin`. Creator hanya mengelola **konten miliknya**; admin semua konten.

### POST `/api/creator/studio/media`
`Content-Type: application/json` **atau** `multipart/form-data` (bila mengirim file).
```json
{
  "title": "Konten Baru",
  "type": "manga",
  "status": "ongoing",
  "synopsis": "Deskripsi...",
  "chapters": 12,
  "release_year": 2026,
  "genre_ids": [1, 2]
}
```
**201 Created** → `data` berisi media (termasuk `cover_url` bila upload).

### GET `/api/creator/studio/media`
List konten milik creator (admin: semua). Mendukung `search`, `type`, `status`, `per_page`.

### GET `/api/creator/studio/media/{id}`
### PUT/PATCH `/api/creator/studio/media/{id}`
### DELETE `/api/creator/studio/media/{id}`

> Mengelola konten milik creator lain → **403**.

---

## 7. File Upload

Endpoint: `POST /api/creator/studio/media/{id}/cover` dan `.../banner`
`Content-Type: multipart/form-data`, field **`file`**.

### Validasi
| Aturan | Cover | Banner | Avatar (`PUT /api/me`) |
|---|---|---|---|
| Tipe | `jpg,jpeg,png,webp` | `jpg,jpeg,png,webp` | `jpg,jpeg,png,webp` |
| Ukuran maks | 2 MB (store) / 4 MB (endpoint upload) | 4 MB | 1 MB |
| SVG | ❌ ditolak | ❌ ditolak | ❌ ditolak |

Respons sukses:
```json
{
  "success": true,
  "message": "Upload cover_image berhasil.",
  "data": { "id": 12, "cover_url": "http://localhost:8000/storage/media/xxxx.png", ... },
  "asset_url": "http://localhost:8000/storage/media/xxxx.png"
}
```

File gagal validasi → **422**:
```json
{ "message": "Format file harus jpg, jpeg, png, atau webp.", "errors": { "file": ["..."] } }
```

### URL Publik
File disimpan di disk `public` (`storage/app/public/media`) dan dapat diakses tanpa token:
```
http://localhost:8000/storage/media/<nama-file>
```
> Pastikan `php artisan storage:link` sudah dijalankan.

### Hapus aset
`DELETE /api/creator/studio/media/{id}/cover` — menghapus file fisik + set kolom `null`.

---

## 8. CORS

Konfigurasi: `config/cors.php`, origin diatur via `.env` → `CORS_ALLOWED_ORIGINS` (pisah koma).

```
CORS_ALLOWED_ORIGINS=http://localhost:5173,http://localhost:3000,http://localhost:8000
```

- Preflight `OPTIONS` → **204** dengan `Access-Control-Allow-Origin`, `Access-Control-Allow-Methods`, `Access-Control-Allow-Headers`.
- Origin di luar daftar → **tidak** mendapat header `Access-Control-Allow-Origin`.
- `supports_credentials = false` (autentikasi memakai Bearer Token, bukan cookie).

---

## 9. Akun Seeder untuk Pengujian

| Email | Username | Password | Role |
|---|---|---|---|
| `admin@flipplay.id` | `admin` | `password123` | admin |
| `creator@flipplay.id` | `creator_flip` | `password123` | creator |
| `alex@example.com` | `alex_pratama` | `password123` | user |

---

## 10. Pengujian dengan Postman

1. **Import** `docs/FlipPlay-Modul5.postman_collection.json` dan `docs/FlipPlay-Modul5.postman_environment.json`.
2. Pilih environment **FlipPlay Modul 5 - Local**.
3. Jalankan folder **1. Authentication**:
   - `Login as Creator` → menyimpan `{{creator_token}}` & `{{token}}`
   - `Login as User` → menyimpan `{{user_token}}`
   - (opsional) login admin manual → simpan ke `{{admin_token}}`
4. Jalankan **2. Public Routes** (tanpa token).
5. Jalankan **4. Role-Based Access** → verifikasi user **403**, creator **200**.
6. Jalankan **5. Creator Studio** → `Create Content` menyimpan `{{media_id}}`.
7. Jalankan **6. File Upload** → pilih file gambar pada field `file`; `Akses URL Publik Gambar` memverifikasi **200 image**.
8. Jalankan **7. CORS** → verifikasi header `Access-Control-Allow-Origin`.

### Uji manual via cURL
```bash
# Login
curl -X POST http://localhost:8000/api/auth/login \
  -H "Accept: application/json" -H "Content-Type: application/json" \
  -d '{"login":"creator@flipplay.id","password":"password123"}'

# Upload cover
curl -X POST http://localhost:8000/api/creator/studio/media/12/cover \
  -H "Authorization: Bearer <TOKEN>" -H "Accept: application/json" \
  -F "file=@cover.png"
```

### Uji otomatis (Pest)
```bash
php artisan test
```
Mencakup: `AuthApiTest`, `RoleAccessTest`, `CreatorStudioTest`, `MediaUploadTest`, `MediaApiTest`.
