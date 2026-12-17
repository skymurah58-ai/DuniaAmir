# AMIRVERSE

Portofolio AMIRVERSE mempertahankan halaman publik dan dashboard admin yang sudah ada. Data baru dibaca dan disimpan melalui Appwrite; Vercel hanya menyajikan hasil build statis.

## Menjalankan lokal

Persyaratan: Node.js 22.12 atau lebih baru.

```sh
npm install
npm run dev
```

Buka `http://localhost:5173` untuk halaman publik dan `http://localhost:5173/admin` untuk dashboard.

Build produksi:

```sh
npm run build
```

Vercel menggunakan `vercel.json`, perintah `npm run build`, dan output directory `dist`.

## Appwrite

Konfigurasi endpoint, project, database, tabel, bucket, dan User ID admin berada di `src/lib/appwrite.js`. ID tersebut merupakan konfigurasi publik; tidak ada API key istimewa atau password di frontend.

Login menerima username `@amirr`, lalu menggunakan akun Appwrite yang sudah ada. Dashboard memeriksa User ID akun setelah login. Tidak ada pendaftaran akun atau verifikasi email pada alur login ini.

Pastikan platform lokal dan domain Vercel terdaftar pada Appwrite. Izin tabel harus mengizinkan pengunjung membaca data publik dan hanya User ID admin membuat, mengubah, atau menghapus baris. Bucket harus mengizinkan baca publik dan operasi tulis hanya untuk admin. Izin Appwrite adalah batas keamanan; menyembunyikan halaman admin bukan pengamanan data.

Kolom yang digunakan:

- `profile`: fitur memakai kolom yang tersedia (`full_name`, `headline`, `bio`, `profile_image_id`, `email`, `instagram_url`, `linkedin_url`, `identity`, `institution`, `period`, dan `skill_set`). Tab Skills & Arsenal menyimpan nama, deskripsi, serta status publikasi di `skill_set`; format daftar satu skill per baris lama tetap dibaca.
- `education`: `institution`, `qualification`, `period`, `description` (String), `sort_order` (Integer).
- `experience`: `position`, `organization`, `period`, `category`, `description` (String), `sort_order` (Integer).
- `projects`: `title`, `tagline`, `field`, `output`, `description`, `status`, `role` (String), `sort_order` (Integer).
- `gallery`: `title`, `album_description`, `caption`, `image` (String; `image` opsional untuk album kosong), `sort_order` (Integer).

Fitur tidak membuat atau mengubah skema, tabel, bucket, maupun konfigurasi Appwrite; kolom yang digunakan harus sudah tersedia. `image` dan `profile_image_id` menyimpan File ID dari bucket, bukan URL lokal. Bucket perlu mengizinkan gambar JPEG, PNG, WebP, GIF, dan BMP dengan batas ukuran maksimal 5 MB.

## Data lokal lama

`server.js`, SQLite di `data/`, dan file di `uploads/` dipertahankan sebagai data/backend lokal lama. Website Vercel tidak lagi memakai backend tersebut; perubahan lokal di SQLite tidak otomatis tersalin ke Appwrite. Tidak ada data yang dihapus atau diimpor otomatis.
