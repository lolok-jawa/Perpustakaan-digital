# Perpustakaan UIN Suka — Aplikasi Mobile Web (Next.js + SQLite)

Implementasi high-fidelity dari desain Figma "Perpustakaan UIN Suka" (folder
`perpustakaan digital/`). Mobile-first (max width 440px di tengah layar), Next.js 15
App Router, TypeScript, Tailwind CSS v4, SQLite lokal via `better-sqlite3`.

## Jalankan

```bash
pnpm install
pnpm dev
```

Buka http://localhost:3000 → diarahkan ke `/login`.
Database `data/perpustakaan.db` dibuat otomatis dan diisi seed saat pertama kali diakses.

Reset database: `pnpm db:reset` lalu restart dev server.

Build produksi: `pnpm build && pnpm start`.

Panduan online/deploy ke GitHub + Vercel/Netlify: lihat [`DEPLOY.md`](./DEPLOY.md).

## Akun demo

| Peran | Username / NIM | Password | Masuk ke |
|---|---|---|---|
| Mahasiswa | `23101010012` (Maylan Himmatal Aliyah) | `perpus123` | Beranda |

Akun admin tidak ditampilkan di halaman login (kredensial dikelola privat).

Mahasiswa shadow (untuk data stok): `23101010021`, `23101010032`, `23101010043`,
`23101010054` — password `perpus123`.

Login memakai cookie session HttpOnly bertanda tangan HMAC; password di-hash scrypt.

## Halaman & alur

| Route | Isi |
|---|---|
| `/login` | Login NIM/username + password, kartu putih di atas latar maroon |
| `/` (Beranda) | Header maroon + search bar + tombol filter. "Buku Terbaru" & "Jurnal" horizontal scroll dengan sampul asli. Bottom nav: Beranda, Cari, Pesan, Profil |
| `/pencarian` | Search bar + tombol filter, tag cepat Semua/Buku/Jurnal, daftar koleksi (sampul, judul, jenis, penulis, lantai, rak, tahun/`Terbit (cek tahun)`, stok). Filter: jenis, ketersediaan, tahun terbit (bottom sheet) |
| `/katalog/[id]` | Detail Buku / Detail Jurnal: tombol back bulat, sampul, judul, penulis/penerbit, pill stok/lantai/rak/tahun/penerbit atau SINTA untuk jurnal, deskripsi/abstrak, tombol Pinjam |
| Pinjam (sheet) | Detail pinjam: stok, lantai · rak, "Pinjam hari ini · 22 Des 2026", "Ambil buku sebelum pukul 17.00", batas kembali 5 hari, denda telat Rp1.000/hari, tombol konfirmasi Pinjam |
| `/pesan` | Kartu pesan: Menunggu diambil (+ Batalkan pinjam + popup konfirmasi), Batal otomatis, Dibatalkan, Peminjaman berhasil, Terlambat + denda (+ tombol Buku rusak / Buku hilang + popup konfirmasi), Pengingat, Dikembalikan |
| `/profil` | Logo avatar, data mahasiswa (Nama, NIM, Prodi, Kampus), Total Denda + Bayar Denda, aturan denda, tombol Keluar |
| Bayar denda | Sheet Pilih pembayaran → Bayar online (QRIS + "Saya sudah bayar") / Bayar offline (petugas + "Sudah dibayar"). Hanya bisa diajukan setelah buku terkait dikembalikan/ditutup. Pengajuan masuk status `pending` (Menunggu verifikasi); denda baru `paid` setelah diverifikasi petugas/admin. |
| `/admin` | Khusus admin: pilih pengguna (daftar user + tambah user baru), per pengguna: buat pinjaman, atur lama pinjam/tempo, konfirmasi ambil, tandai kembali, tandai rusak/hilang, kelola denda (tambah/ubah nominal/verifikasi lunas/tolak pembayaran/belum lunas/hapus), plus kelola koleksi |

Redirect: `/peminjaman` → `/pesan`, `/katalog` → `/pencarian`.

### Status peminjaman

- `menunggu` — diajukan, harus diambil sebelum pukul 17.00 WIB (deadline otomatis:
  17.00 hari ini, atau 17.00 besok bila sudah lewat 17.00). Lewat deadline →
  `batal_otomatis` (diproses saat halaman dibuka).
- `dipinjam` — sudah diambil (petugas konfirmasi di panel admin). Masa pinjam 5 hari
  sejak pengajuan; lewat tempo → denda Rp1.000/hari yang otomatis tercatat di `fines`.
- `dibatalkan` — dibatalkan manual oleh mahasiswa saat masih `menunggu`.
- `dikembalikan`, `rusak`, `hilang` — ditutup lewat admin atau laporan mahasiswa
  (rusak Rp25.000, hilang Rp100.000, ditambahkan ke Total Denda).

### Denda & verifikasi

- Status denda: `unpaid` (belum lunas), `pending` (menunggu verifikasi),
  `paid` (lunas).
- Pelunasan hanya bisa diajukan jika buku terkait sudah dikembalikan/ditutup
  (`dikembalikan`/`rusak`/`hilang`), atau denda manual tanpa pinjaman. Selama
  buku masih `menunggu`/`dipinjam`, tombol Bayar Denda terkunci dan server
  menolak pengajuan.
- Pembayaran online/offline dari mahasiswa mengubah denda menjadi `pending`
  (mencatat `submitted_at` dan `method`), belum `paid`.
- Admin memverifikasi (`Verifikasi lunas` → `paid`) atau menolak (`Tolak
  pembayaran` → kembali `unpaid`). Verifikasi lunas juga terkunci jika buku
  belum dikembalikan.

## API JSON

- `GET /api/books?q=&type=buku|jurnal&tersedia=1&tahun=&limit=`
- `GET /api/loans` (perlu login — daftar pinjaman user)
- `POST /api/loans` body `{ "bookId": 1 }` (perlu login — ajukan pinjam)
- `GET /api/loans` mengembalikan 401 bila belum login.

## Struktur

```
app/
  layout.tsx                 root layout, font Poppins
  login/page.tsx             halaman login
  (app)/layout.tsx           shell mobile + auth guard + bottom nav
  (app)/page.tsx             beranda
  (app)/pencarian/page.tsx   pencarian + hasil
  (app)/katalog/[id]/page.tsx detail buku/jurnal
  (app)/pesan/page.tsx       pesan (diturunkan dari status pinjaman)
  (app)/profil/page.tsx      profil + denda
  admin/page.tsx             panel admin (khusus role admin)
  actions.ts                 server actions (login, pinjam, batal, lapor, bayar, admin)
  api/books, api/loans       REST JSON
components/
  PencarianClient.tsx        header pencarian + bottom sheet filter
  PinjamButton.tsx           tombol Pinjam + bottom sheet konfirmasi
  PesanClient.tsx            daftar pesan + popup batal/rusak/hilang
  ProfilClient.tsx           kartu profil + sheet pembayaran (QRIS/offline)
  AdminAddBookForm.tsx, BottomNav.tsx, BackButton.tsx, BookCover.tsx, icons.tsx
lib/
  db.ts       SQLite: skema, seed, query buku/user/loan/fine, logika status
  auth.ts     session cookie HMAC, requireUser, requireAdmin
  seed.ts     user demo, 8 koleksi (5 buku + 3 jurnal), contoh peminjaman
  format.ts   tanggal Indonesia, rupiah, deadline 17.00 WIB, late days
  covers.ts   resolver sampul /covers/<slug>.<ext>
data/perpustakaan.db         database SQLite (auto-generate)
public/covers/               sampul hasil ekstrak dari folder "perpustakaan digital/sampul"
perpustakaan digital/        aset sumber dari desain (screenshot + sampul)
```

## Skema database (SQLite, user_version 2)

- `users(id, username UNIQUE, password, role, name, nim, prodi, campus, created_at)`
- `books(id, slug UNIQUE, title, author, publisher, year, type, description, cover, floor, shelf, stock, sinta, created_at)`
- `loans(id, user_id, book_id, status, created_at, pickup_deadline, picked_at, due_at, returned_at, closed_at)`
- `fines(id, user_id, loan_id, type, amount, description, status, created_at, paid_at, method)`

Stok tersedia = `stock - COUNT(loans dengan status menunggu/dipinjam)`. Minimal 1 eksemplar selalu disisakan untuk perpustakaan: koleksi hanya bisa dipinjam jika stok tersedia `> 1`. Pengembalian buku otomatis menambah ketersediaan; admin bisa menekan `+ Stok` di daftar koleksi atau mengubah stok lewat edit koleksi (minimal = pinjaman aktif + 1).

Batas pinjaman aktif per pengguna: maksimal **3 buku** (status `menunggu` + `dipinjam` dihitung). Pinjaman ke-4 ditolak untuk mahasiswa maupun admin sampai ada yang dikembalikan/dibatalkan.

## Data seed

Buku: Pengantar Ilmu Hukum, Memahami Dasar-Dasar Konseling, Algoritma dan Pemrograman,
Psikologi Perkembangan Anak dan Remaja, Pengantar Ilmu Hukum Tata Negara.
Jurnal: Golden Age (SINTA 2), Hisbah (SINTA 4), Al-Ahwal (SINTA 1).

Sampul sudah dipasang di `public/covers/` dengan nama sesuai slug, jadi UI langsung
memakai gambar asli. Koleksi baru yang belum punya sampul memakai cover generatif.

Peminjaman seed untuk Maylan: 1 menunggu diambil, 1 batal otomatis, 1 aktif, 1 terlambat
3 hari (denda Rp3.000). Pinjaman mahasiswa shadow dipakai untuk mencocokkan angka stok
seperti desain (3/5, 0/4, 2/4, 4/6, 2/2).
