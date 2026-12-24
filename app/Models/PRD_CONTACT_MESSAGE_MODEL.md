# PRD & Panduan Teknis Model: ContactMessage (`app/Models/ContactMessage.php`)

Dokumen ini adalah panduan spesifikasi teknis khusus untuk mengimplementasikan dan mengembangkan file **`app/Models/ContactMessage.php`**.

---

## 1. Identitas & Peran Model

* **File:** `app/Models/ContactMessage.php`
* **Tabel Database:** `contact_messages`
* **Peran Bisnis:**
  * Menampung formulir aspirasi, pertanyaan, rekomendasi judul anime, dan kerja sama dari form kontak di landing page FlipPlay.
  * Memungkinkan admin membaca dan memfilter status pesan masuk (`'unread'`, `'read'`, `'responded'`).

---

## 2. Struktur Kolom Database (`contact_messages`)

| Nama Kolom | Tipe Data | Keterangan |
| :--- | :--- | :--- |
| `id` | `BIGINT UNSIGNED` | Primary Key, Auto Increment |
| `name` | `VARCHAR(100)` | Nama lengkap pengirim pesan |
| `email` | `VARCHAR(150)` | Alamat email aktif pengirim |
| `subject` | `ENUM` | Nilai: `'umum'`, `'rekomendasi'`, `'kendala'`, `'kerjasama'` |
| `message` | `TEXT` | Isi pesan pengirim |
| `status` | `ENUM` | Nilai: `'unread'`, `'read'`, `'responded'` (default: `'unread'`) |
| `created_at` | `TIMESTAMP` | Waktu pesan dikirimkan |

*(Catatan: Model ini berdiri sendiri / standalone, tidak memiliki relasi Foreign Key ke tabel lain).*

---

## 3. Spesifikasi Properti Model

### A. Mass Assignment (`$fillable`)
```php
protected $fillable = [
    'name',
    'email',
    'subject',
    'message',
    'status',
];
```

### B. Timestamps
Tabel ini hanya memiliki kolom `created_at` (tanpa `updated_at`). Matikan timestamps ganda:
```php
public $timestamps = false;
```

---

## 4. Definisi Relasi Eloquent
Model `ContactMessage` **tidak memiliki relasi** ke tabel lain karena tamu umum yang belum login pun diperbolehkan mengirim pesan kontak.

---

## 5. Fitur Pembantu (Query Scopes)
Tambahkan filter cepat untuk dashboard admin:

```php
// Mengambil hanya pesan yang belum dibaca admin
public function scopeUnread($query)
{
    return $query->where('status', 'unread');
}
```

---

## 6. Contoh Skenario Penggunaan di Controller

### Kasus A: Menerima Submit Formulir Kontak dari Pengunjung
```php
public function store(Request $request)
{
    $validated = $request->validate([
        'name'    => ['required', 'string', 'max:100'],
        'email'   => ['required', 'email', 'max:150'],
        'subject' => ['required', 'in:umum,rekomendasi,kendala,kerjasama'],
        'message' => ['required', 'string', 'min:10'],
    ]);

    ContactMessage::create($validated);

    return back()->with('success', 'Pesanmu berhasil terkirim. Terima kasih!');
}
```

---

## 7. Checklist Pengerjaan Mandiri `ContactMessage.php`

- [ ] Daftarkan `$fillable` (`name`, `email`, `subject`, `message`, `status`).
- [ ] Atur `public $timestamps = false;`.
- [ ] (Opsional) Tambahkan scope `scopeUnread`.
