# AMIR RABBANI | AMIRVERSE

Portfolio editorial Gen-Z (hitam / putih / abu-abu + 1 aksen) + dashboard admin beneran.
Bukan mockup: konten publik tersimpan di database SQLite, foto tersimpan di `uploads/`, login admin pakai session + bcrypt.

## 1. Cara menjalankan lokal

```bash
cd amirverse
npm install
cp .env.example .env
# Isi SESSION_SECRET dengan string acak minimal 32 karakter,
# lalu atur ADMIN_USERNAME dan ADMIN_PASSWORD (minimal 12 karakter).
npm start
```

Konfigurasi `.env` wajib diisi sebelum menjalankan server. Buat secret acak dengan:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Server memerlukan Node.js 22.9 atau lebih baru.

Buka:

- Publik: http://localhost:3000
- Admin: http://localhost:3000/admin

Saat database kosong, akun admin dibuat menggunakan `ADMIN_USERNAME` dan `ADMIN_PASSWORD`.
Kredensial tidak memiliki nilai bawaan; atur keduanya sebelum server pertama kali dijalankan.

### Deploy ke Vercel

Tambahkan `SESSION_SECRET`, `ADMIN_USERNAME`, dan `ADMIN_PASSWORD` di Project Settings → Environment Variables, lalu deploy ulang. File `.env` lokal tidak diunggah.

Di Vercel, SQLite dan upload ditulis ke direktori sementara fungsi. Isinya bisa hilang saat fungsi dibuat ulang dan tidak cocok untuk penyimpanan persisten. Gunakan database dan penyimpanan file eksternal sebelum mengandalkan perubahan dari dashboard admin.

## 2. Struktur file

```
amirverse/
  server.js            → Express API + auth + upload + SQLite (node:sqlite)
  package.json
  .env.example         → konfigurasi (PORT, SESSION_SECRET, ADMIN_*)
  public/
    index.html         → halaman publik (Home, About, Education, Experience, Projects, Gallery, Contact)
    admin.html         → dashboard /admin (mobile-friendly)
    css/style.css      → styling editorial
    js/public.js       → fetch API publik + lightbox + animasi
    js/admin.js        → CRUD dashboard + upload
  uploads/             → penyimpanan gambar (hanya gambar, maks 5 MB)
  data/                → amirverse.sqlite (dibuat otomatis, jangan di-commit)
```

## 3. API

Publik (GET): `/api/profile /api/education /api/org /api/professional /api/project /api/albums /api/social /api/skills`
Auth: `POST /api/auth/login|logout`, `GET /api/auth/me`, `POST /api/auth/change-password`
Admin (wajib login): `PUT /api/profile|social|project`, CRUD `/api/education|org_experience|professional|albums`, CRUD `/api/photos`, `POST /api/upload` (multipart `image`).

## 4. Catatan keamanan & kejujuran data

- Password tidak ada di frontend; hash bcrypt hanya di server/database.
- Upload difilter MIME gambar + limit 5 MB, disajikan statis dari `/uploads`.
- Tidak ada klaim berlebihan: jika album kosong / foto belum ada, tampil placeholder netral "Ganti via dashboard /admin".
- Hanya 1 proyek (Skena Digital) sesuai instruksi. Magang PT Semen Padang tampil tanpa detail pekerjaan.
- Kemampuan statis: Word, Excel, Access, PowerPoint (bisa dipindah ke DB bila perlu).
```
