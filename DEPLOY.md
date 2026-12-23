# Panduan Online — Perpustakaan UIN Suka

Panduan deploy aplikasi Next.js + SQLite ini ke **GitHub → Vercel / Netlify**.

---

## Ringkasan Alur

1. Persiapan lokal (build check, env, git config)
2. Buat repo GitHub & push kode
3. Deploy ke Vercel (atau Netlify) via GitHub
4. Isi environment variables
5. Verifikasi hasil online
6. Pahami batasan SQLite di serverless + opsi data persisten

---

## Tahap 0 — Persiapan Lokal

### 0.1 Cek file yang tidak boleh ikut ke-commit

`.gitignore` sudah mengabaikan:

- `node_modules/`
- `.next/`
- `data/*.db`, `data/*.db-*`
- `.env`, `.env.local`
- `*.log`

Jangan pernah commit database lokal atau file `.env`.

### 0.2 File environment

Contoh variabel ada di `.env.example`:

| Variabel | Wajib | Keterangan |
|---|---|---|
| `SESSION_SECRET` | Ya (produksi) | String acak panjang untuk tanda tangan cookie session. Buat dengan `openssl rand -hex 32`. |
| `ADMIN_PASSWORD` | Disarankan | Password akun admin (`admin`) saat database pertama kali di-seed. |
| `LIBRARY_DB_PATH` | Ya di Vercel/Netlify | Lokasi file SQLite. Di serverless gunakan `/tmp/perpustakaan.db`. |

### 0.3 Build check lokal

```bash
cd /home/alipcyber77/go
pnpm install
pnpm build
```

Kalau build lolos, lanjut ke git.

### 0.4 Set identitas git (sekali per mesin)

```bash
git config --global user.name "Nama Kamu"
git config --global user.email "email@kamu.com"
```

---

## Tahap 1 — Buat Repo GitHub

### 1.1 Buat repository kosong

1. Buka https://github.com/new
2. **Repository name**: `perpustakaan-uin-suka` (atau nama lain)
3. Pilih **Public** atau **Private** — keduanya bisa diimpor Vercel/Netlify
4. **Jangan** centang "Add a README", ".gitignore", atau "license" — biarkan repo kosong
5. Klik **Create repository**

### 1.2 Push kode dari lokal

Jalankan dari `/home/alipcyber77/go`:

```bash
git init -b main
git add .
git status   # pastikan data/*.db dan .env TIDAK ada di daftar
git commit -m "Initial commit: Perpustakaan UIN Suka"
git remote add origin https://github.com/USERNAME/perpustakaan-uin-suka.git
git push -u origin main
```

Ganti `USERNAME` dengan username GitHub kamu.

- Via SSH: `git@github.com:USERNAME/perpustakaan-uin-suka.git`
- Via HTTPS: password = **Personal Access Token** (GitHub → Settings → Developer settings → Personal access tokens), bukan password akun.

### 1.3 Cek hasil push

Buka halaman repo di GitHub, pastikan:

- `app/`, `components/`, `lib/`, `public/`, `package.json`, `pnpm-lock.yaml` ada
- `data/` tidak berisi file `.db`
- `.env` tidak ada
- `public/covers/*.jpg` ikut ter-commit

---

## Tahap 2 — Deploy ke Vercel

### 2.1 Import project

1. Buka https://vercel.com → login dengan GitHub
2. **Add New → Project → Import** repo `perpustakaan-uin-suka`
3. Framework Preset: **Next.js** (otomatis)
4. Root Directory: `.`
5. Build Command & Output: biarkan default (`pnpm build` / `.next`)

### 2.2 Environment Variables

Tambahkan di bagian **Environment Variables** (Production, Preview, Development):

| Key | Value |
|---|---|
| `SESSION_SECRET` | hasil `openssl rand -hex 32` |
| `ADMIN_PASSWORD` | password admin pilihanmu |
| `LIBRARY_DB_PATH` | `/tmp/perpustakaan.db` |

Catatan:

- `ADMIN_PASSWORD` hanya dipakai saat database pertama kali di-seed. Mengubahnya setelah DB terbentuk tidak mengubah password admin yang sudah ada (ubah lewat menu edit pengguna di `/admin`).
- `SESSION_SECRET` harus tetap sama antar-deploy; kalau berubah, semua user ter-logout.
- `LIBRARY_DB_PATH=/tmp/perpustakaan.db` wajib karena folder project di Vercel read-only.

### 2.3 Deploy

1. Klik **Deploy**
2. Tunggu build selesai (±1–2 menit)
3. Buka URL `https://nama-project.vercel.app`

### 2.4 Setelah deploy

- Pertama kali halaman dibuka, database dibuat otomatis di `/tmp/perpustakaan.db` dan di-seed.
- Login mahasiswa: `23101010012` / `perpus123`
- Login admin: `admin` / nilai `ADMIN_PASSWORD`

### 2.5 Update berikutnya

```bash
git add .
git commit -m "Update ..."
git push
```

Vercel otomatis redeploy dari branch `main`.

---

## Tahap 3 — Deploy ke Netlify (Alternatif)

### 3.1 Import project

1. Buka https://app.netlify.com → **Add new site → Import an existing project → GitHub**
2. Pilih repo `perpustakaan-uin-suka`
3. Build command: `pnpm build`
4. Publish directory: `.next`
   (Netlify otomatis memakai `@netlify/plugin-nextjs` untuk Next.js App Router)
5. Pastikan versi Node 20/22 di **Site configuration → Build & deploy → Environment → Node version**

### 3.2 Environment Variables

**Site configuration → Environment variables**, tambahkan:

| Key | Value |
|---|---|
| `SESSION_SECRET` | hasil `openssl rand -hex 32` |
| `ADMIN_PASSWORD` | password admin pilihanmu |
| `LIBRARY_DB_PATH` | `/tmp/perpustakaan.db` |

### 3.3 Deploy

1. Klik **Deploy site**
2. Tunggu build selesai, buka URL `https://nama-site.netlify.app`

---

## Tahap 4 — Verifikasi Online

Checklist setelah aplikasi online:

- [ ] `/login` tampil, desain mobile max-width 440px benar
- [ ] Login mahasiswa `23101010012` / `perpus123` → masuk Beranda
- [ ] Login admin `admin` / `ADMIN_PASSWORD` → masuk `/admin`
- [ ] Admin bisa pilih user, tambah user, buat pinjaman, atur tempo, kelola denda
- [ ] Admin bisa edit koleksi (judul, pengarang, deskripsi, tag, stok)
- [ ] Koleksi stok tersisa 1 tidak bisa dipinjam (tombol nonaktif)
- [ ] Pinjam buku → muncul di `/pesan` → admin konfirmasi ambil
- [ ] Sampul bawaan `/covers/*.jpg` tampil
- [ ] Logout dari `/profil` kembali ke `/login`

---

## Tahap 5 — Batasan SQLite di Serverless

Vercel dan Netlify menjalankan aplikasi sebagai serverless function:

- Filesystem hanya writable di `/tmp`
- Isi `/tmp` **tidak persisten** — hilang saat instance dingin, restart, atau redeploy
- Folder `public/` read-only — **upload sampul baru lewat edit koleksi akan gagal** di Vercel/Netlify

Artinya untuk mode demo:

- Data user, pinjaman, denda bisa kembali ke kondisi seed kapan saja
- Cocok untuk portofolio / demo publik
- Untuk data yang benar-benar awet, pilih salah satu opsi di bawah

### Opsi A — Migrasi database ke Turso (libSQL)

- Tetap di Vercel/Netlify
- Ganti driver `better-sqlite3` ke `@libsql/client` / Turso
- Sampul pindah ke Vercel Blob / S3 / Supabase Storage
- Butuh refactor `lib/db.ts` (fungsi saat ini sinkron) dan alur upload cover

### Opsi B — Host dengan persistent disk

- Railway / Render / Fly.io / VPS
- Mount volume ke folder data, misal `/data`
- Set `LIBRARY_DB_PATH=/data/perpustakaan.db`
- Kode hampir tanpa perubahan
- Upload sampul di `public/covers` juga perlu volume atau tetap di disk persisten aplikasi

---

## Troubleshooting

| Gejala | Penyebab | Solusi |
|---|---|---|
| Build gagal saat compile `better-sqlite3` | Versi Node tidak cocok | Set Node 20/22 di setelan project (Vercel: Settings → General → Node.js Version) |
| Halaman 500 `EROFS` / `EACCES` | DB mencoba menulis ke folder read-only | Set `LIBRARY_DB_PATH=/tmp/perpustakaan.db` lalu redeploy |
| Login selalu balik ke `/login` | `SESSION_SECRET` belum diset atau berubah | Set satu nilai tetap, redeploy |
| Data hilang setelah beberapa saat | `/tmp` serverless ephemeral | Normal di serverless; pakai Turso atau host dengan volume |
| Upload sampul gagal | `public/` read-only di serverless | Pakai host dengan disk persisten atau storage eksternal |
| Gambar sampul tidak muncul | `public/covers` tidak ter-commit | Cek `git ls-files public/covers`, commit ulang |
| Push GitHub ditolak | Pakai password akun | Pakai Personal Access Token atau SSH key |

---

## Perintah Ringkas

```bash
# Build check
pnpm build

# Push ke GitHub
git init -b main
git add .
git commit -m "Initial commit: Perpustakaan UIN Suka"
git remote add origin https://github.com/USERNAME/perpustakaan-uin-suka.git
git push -u origin main

# Generate secret
openssl rand -hex 32
```
