import type { BookType, LoanStatus, UserRole } from "./types";
import { DAY_MS, addDays, nextPickupDeadline } from "./format";

export interface SeedUser {
  username: string;
  password: string;
  role: UserRole;
  name: string;
  nim: string;
  prodi: string;
  campus: string;
}

export const DEMO_STUDENT = { username: "23101010012", password: "perpus123" };
export const DEMO_ADMIN = {
  username: "admin",
  password: process.env.ADMIN_PASSWORD ?? "admin123",
};

export const SEED_USERS: SeedUser[] = [
  {
    username: DEMO_STUDENT.username,
    password: DEMO_STUDENT.password,
    role: "mahasiswa",
    name: "Maylan Himmatal Aliyah",
    nim: "23101010012",
    prodi: "Bimbingan Konseling Islam",
    campus: "UIN Sunan Kalijaga Yogyakarta",
  },
  {
    username: DEMO_ADMIN.username,
    password: DEMO_ADMIN.password,
    role: "admin",
    name: "Admin Perpustakaan",
    nim: "-",
    prodi: "Perpustakaan UIN Sunan Kalijaga",
    campus: "UIN Sunan Kalijaga Yogyakarta",
  },
  {
    username: "23101010021",
    password: "perpus123",
    role: "mahasiswa",
    name: "Rani Kusuma Wardani",
    nim: "23101010021",
    prodi: "Ilmu Perpustakaan",
    campus: "UIN Sunan Kalijaga Yogyakarta",
  },
  {
    username: "23101010032",
    password: "perpus123",
    role: "mahasiswa",
    name: "Fajar Nugroho",
    nim: "23101010032",
    prodi: "Hukum Tata Negara",
    campus: "UIN Sunan Kalijaga Yogyakarta",
  },
  {
    username: "23101010043",
    password: "perpus123",
    role: "mahasiswa",
    name: "Dimas Arya Pratama",
    nim: "23101010043",
    prodi: "Psikologi",
    campus: "UIN Sunan Kalijaga Yogyakarta",
  },
  {
    username: "23101010054",
    password: "perpus123",
    role: "mahasiswa",
    name: "Zahra Aulia Rahma",
    nim: "23101010054",
    prodi: "Pendidikan Islam Anak Usia Dini",
    campus: "UIN Sunan Kalijaga Yogyakarta",
  },
];

export interface SeedBook {
  slug: string;
  title: string;
  author: string;
  publisher: string;
  year: number;
  type: BookType;
  description: string;
  cover: string;
  floor: string;
  shelf: string;
  stock: number;
  sinta: number | null;
}

export const SEED_BOOKS: SeedBook[] = [
  {
    slug: "pengantar-ilmu-hukum",
    title: "Pengantar Ilmu Hukum",
    author: "Peter Mahmud Marzuki",
    publisher: "Prenada Media",
    year: 2009,
    type: "buku",
    description:
      "Membahas konsep dasar ilmu hukum, norma, sumber hukum, dan penerapannya.",
    cover: "",
    floor: "Lantai 2",
    shelf: "Rak B-11",
    stock: 5,
    sinta: null,
  },
  {
    slug: "memahami-dasar-dasar-konseling",
    title: "Memahami Dasar-Dasar Konseling",
    author: "Namora Lumongga Lubis",
    publisher: "Kencana",
    year: 2011,
    type: "buku",
    description:
      "Mengupas konsep dasar, pendekatan, dan keterampilan praktik konseling yang aplikatif bagi mahasiswa dan praktisi.",
    cover: "",
    floor: "Lantai 2",
    shelf: "Rak B-12",
    stock: 4,
    sinta: null,
  },
  {
    slug: "algoritma-dan-pemrograman",
    title: "Algoritma dan Pemrograman",
    author: "Rinaldi Munir & Leony Lidya",
    publisher: "Informatika",
    year: 2016,
    type: "buku",
    description:
      "Membahas dasar algoritma dan teknik pemrograman dalam bahasa C, C++, serta Python, dilengkapi contoh soal dan penyelesaiannya.",
    cover: "",
    floor: "Lantai 2",
    shelf: "Rak B-13",
    stock: 4,
    sinta: null,
  },
  {
    slug: "psikologi-perkembangan-anak-dan-remaja",
    title: "Psikologi Perkembangan Anak dan Remaja",
    author: "Syamsu Yusuf",
    publisher: "Remaja Rosdakarya",
    year: 2012,
    type: "buku",
    description:
      "Membahas tahapan perkembangan fisik, kognitif, sosial, dan emosi anak hingga remaja beserta implikasinya dalam pendidikan.",
    cover: "",
    floor: "Lantai 2",
    shelf: "Rak B-14",
    stock: 6,
    sinta: null,
  },
  {
    slug: "pengantar-ilmu-hukum-tata-negara",
    title: "Pengantar Ilmu Hukum Tata Negara",
    author: "Jimly Asshiddiqie",
    publisher: "Rajawali Pers",
    year: 2012,
    type: "buku",
    description:
      "Menjelaskan dasar-dasar hukum tata negara, konstitusi, lembaga negara, serta hubungan antar cabang kekuasaan.",
    cover: "",
    floor: "Lantai 2",
    shelf: "Rak B-15",
    stock: 3,
    sinta: null,
  },
  {
    slug: "golden-age",
    title: "Golden Age",
    author: "UIN Sunan Kalijaga",
    publisher: "UIN Sunan Kalijaga",
    year: 0,
    type: "jurnal",
    description:
      "Jurnal Prodi Pendidikan Islam Anak Usia Dini UIN Sunan Kalijaga. Memuat penelitian tentang pendidikan dan tumbuh kembang anak usia dini, terutama di masyarakat Muslim.",
    cover: "",
    floor: "Lantai 3",
    shelf: "Rak J-11",
    stock: 2,
    sinta: 2,
  },
  {
    slug: "hisbah",
    title: "Hisbah",
    author: "UIN Sunan Kalijaga",
    publisher: "UIN Sunan Kalijaga",
    year: 0,
    type: "jurnal",
    description:
      "Jurnal Bimbingan dan Konseling Islam yang memuat kajian bimbingan, konseling, dan psikologi Islam.",
    cover: "",
    floor: "Lantai 3",
    shelf: "Rak J-12",
    stock: 2,
    sinta: 4,
  },
  {
    slug: "al-ahwal",
    title: "Al-Ahwal",
    author: "UIN Sunan Kalijaga",
    publisher: "UIN Sunan Kalijaga",
    year: 0,
    type: "jurnal",
    description:
      "Jurnal Hukum Keluarga dan Peradilan Islam. Mengkaji isu perkawinan, waris, dan peradilan agama di Indonesia.",
    cover: "",
    floor: "Lantai 3",
    shelf: "Rak J-10",
    stock: 2,
    sinta: 1,
  },
];

export interface SeedLoan {
  username: string;
  bookSlug: string;
  status: LoanStatus;
  /** ISO timestamps */
  createdAt: string;
  pickupDeadline: string;
  pickedAt: string | null;
  dueAt: string;
  returnedAt: string | null;
  closedAt: string | null;
}

export function buildSeedLoans(now = new Date()): SeedLoan[] {
  const iso = (ms: number) => new Date(ms).toISOString();
  const nowMs = now.getTime();
  const h = (hours: number) => iso(nowMs + hours * 60 * 60 * 1000);

  const maylanPendingDeadline = nextPickupDeadline(now).toISOString();

  return [
    // Maylan — menunggu diambil
    {
      username: DEMO_STUDENT.username,
      bookSlug: "pengantar-ilmu-hukum",
      status: "menunggu",
      createdAt: h(-0.2),
      pickupDeadline: maylanPendingDeadline,
      pickedAt: null,
      dueAt: iso(addDays(now, 5).getTime()),
      returnedAt: null,
      closedAt: null,
    },
    // Maylan — batal otomatis (tidak diambil sampai 17.00)
    {
      username: DEMO_STUDENT.username,
      bookSlug: "psikologi-perkembangan-anak-dan-remaja",
      status: "batal_otomatis",
      createdAt: h(-20),
      pickupDeadline: h(-8),
      pickedAt: null,
      dueAt: h(-8 + 5 * 24),
      returnedAt: null,
      closedAt: h(-8),
    },
    // Maylan — peminjaman berhasil / aktif
    {
      username: DEMO_STUDENT.username,
      bookSlug: "pengantar-ilmu-hukum-tata-negara",
      status: "dipinjam",
      createdAt: h(-26),
      pickupDeadline: h(-25),
      pickedAt: h(-25),
      dueAt: h(-26 + 5 * 24),
      returnedAt: null,
      closedAt: null,
    },
    // Maylan — terlambat 3 hari, denda Rp3.000
    {
      username: DEMO_STUDENT.username,
      bookSlug: "algoritma-dan-pemrograman",
      status: "dipinjam",
      createdAt: iso(nowMs - 8 * DAY_MS),
      pickupDeadline: iso(nowMs - 8 * DAY_MS + 5 * 60 * 60 * 1000),
      pickedAt: iso(nowMs - 8 * DAY_MS + 2 * 60 * 60 * 1000),
      dueAt: iso(nowMs - 3 * DAY_MS - 6 * 60 * 60 * 1000),
      returnedAt: null,
      closedAt: null,
    },
    // Shadow borrowers — melengkapi stok seperti mockup
    // Konseling 0/4
    ...["23101010021", "23101010032", "23101010043", "23101010054"].map(
      (username, i) => ({
        username,
        bookSlug: "memahami-dasar-dasar-konseling",
        status: "dipinjam" as LoanStatus,
        createdAt: h(-50 - i * 6),
        pickupDeadline: h(-44 - i * 6),
        pickedAt: h(-44 - i * 6),
        dueAt: h(-50 - i * 6 + 5 * 24),
        returnedAt: null,
        closedAt: null,
      }),
    ),
    // Algoritma 2/4 (+1 shadow)
    {
      username: "23101010021",
      bookSlug: "algoritma-dan-pemrograman",
      status: "dipinjam",
      createdAt: h(-72),
      pickupDeadline: h(-66),
      pickedAt: h(-66),
      dueAt: h(-72 + 5 * 24),
      returnedAt: null,
      closedAt: null,
    },
    // Psikologi 4/6 (+2 shadow)
    {
      username: "23101010032",
      bookSlug: "psikologi-perkembangan-anak-dan-remaja",
      status: "dipinjam",
      createdAt: h(-40),
      pickupDeadline: h(-34),
      pickedAt: h(-34),
      dueAt: h(-40 + 5 * 24),
      returnedAt: null,
      closedAt: null,
    },
    {
      username: "23101010043",
      bookSlug: "psikologi-perkembangan-anak-dan-remaja",
      status: "dipinjam",
      createdAt: h(-30),
      pickupDeadline: h(-24),
      pickedAt: h(-24),
      dueAt: h(-30 + 5 * 24),
      returnedAt: null,
      closedAt: null,
    },
    // Pengantar Ilmu Hukum 3/5 (+1 shadow + Maylan menunggu)
    {
      username: "23101010054",
      bookSlug: "pengantar-ilmu-hukum",
      status: "dipinjam",
      createdAt: h(-60),
      pickupDeadline: h(-54),
      pickedAt: h(-54),
      dueAt: h(-60 + 5 * 24),
      returnedAt: null,
      closedAt: null,
    },
  ];
}
