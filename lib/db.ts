import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";
import { SEED_USERS, SEED_BOOKS, buildSeedLoans } from "./seed";
import { hashPassword } from "./password";
import {
  DAY_MS,
  FINE_DAMAGED,
  FINE_LOST,
  FINE_PER_DAY,
  LOAN_DAYS,
  MIN_LIBRARY_STOCK,
  MAX_ACTIVE_LOANS,
  addDays,
  nextPickupDeadline,
  slugify,
} from "./format";
import type {
  Book,
  BookType,
  Fine,
  FineStatus,
  FineType,
  Loan,
  LoanStatus,
  User,
} from "./types";

const DB_PATH =
  process.env.LIBRARY_DB_PATH ??
  path.join(process.cwd(), "data", "perpustakaan.db");

const SCHEMA_VERSION = 4;

const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT NOT NULL UNIQUE,
  password TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'mahasiswa' CHECK (role IN ('mahasiswa', 'admin')),
  name TEXT NOT NULL,
  nim TEXT NOT NULL DEFAULT '',
  prodi TEXT NOT NULL DEFAULT '',
  campus TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS books (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  author TEXT NOT NULL,
  publisher TEXT NOT NULL DEFAULT '',
  year INTEGER NOT NULL DEFAULT 0,
  type TEXT NOT NULL DEFAULT 'buku' CHECK (type IN ('buku', 'jurnal')),
  description TEXT NOT NULL DEFAULT '',
  cover TEXT NOT NULL DEFAULT '',
  floor TEXT NOT NULL DEFAULT '',
  shelf TEXT NOT NULL DEFAULT '',
  stock INTEGER NOT NULL DEFAULT 1 CHECK (stock >= 0),
  sinta INTEGER,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS loans (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  book_id INTEGER NOT NULL REFERENCES books(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'menunggu'
    CHECK (status IN ('menunggu','dipinjam','dibatalkan','batal_otomatis','dikembalikan','rusak','hilang')),
  created_at TEXT NOT NULL,
  pickup_deadline TEXT NOT NULL,
  picked_at TEXT,
  due_at TEXT NOT NULL,
  returned_at TEXT,
  closed_at TEXT
);

CREATE TABLE IF NOT EXISTS fines (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  loan_id INTEGER REFERENCES loans(id) ON DELETE SET NULL,
  type TEXT NOT NULL CHECK (type IN ('terlambat','rusak','hilang')),
  amount INTEGER NOT NULL DEFAULT 0,
  description TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'unpaid' CHECK (status IN ('unpaid','pending','paid')),
  manual INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  submitted_at TEXT,
  paid_at TEXT,
  method TEXT
);

CREATE INDEX IF NOT EXISTS idx_loans_user ON loans(user_id);
CREATE INDEX IF NOT EXISTS idx_loans_book ON loans(book_id);
CREATE INDEX IF NOT EXISTS idx_fines_user ON fines(user_id);
`;

const BOOK_SELECT = `
  SELECT b.*,
    MAX(0, b.stock - COALESCE((
      SELECT COUNT(*) FROM loans l
      WHERE l.book_id = b.id AND l.status IN ('menunggu', 'dipinjam')
    ), 0)) AS available
  FROM books b
`;

const LOAN_SELECT = `
  SELECT l.id, l.user_id, l.book_id, l.status, l.created_at, l.pickup_deadline,
         l.picked_at, l.due_at, l.returned_at, l.closed_at,
         b.title AS book_title, b.author AS book_author, b.slug AS book_slug,
         b.type AS book_type, b.cover AS book_cover, b.floor AS book_floor,
         b.shelf AS book_shelf, b.sinta AS book_sinta, b.publisher AS book_publisher,
         b.year AS book_year,
         u.name AS borrower_name, u.nim AS borrower_nim
  FROM loans l
  JOIN books b ON b.id = l.book_id
  JOIN users u ON u.id = l.user_id
`;

const FINE_SELECT = `
  SELECT f.*, b.title AS book_title, l.status AS loan_status
  FROM fines f
  LEFT JOIN loans l ON l.id = f.loan_id
  LEFT JOIN books b ON b.id = l.book_id
`;

export interface UserWithPassword extends User {
  password: string;
}

interface UserRow {
  id: number;
  username: string;
  password: string;
  role: "mahasiswa" | "admin";
  name: string;
  nim: string;
  prodi: string;
  campus: string;
  created_at: string;
}

interface BookRow {
  id: number;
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
  created_at: string;
  available: number;
}

interface LoanRow {
  id: number;
  user_id: number;
  book_id: number;
  status: LoanStatus;
  created_at: string;
  pickup_deadline: string;
  picked_at: string | null;
  due_at: string;
  returned_at: string | null;
  closed_at: string | null;
  book_title: string;
  book_author: string;
  book_slug: string;
  book_type: BookType;
  book_cover: string;
  book_floor: string;
  book_shelf: string;
  book_sinta: number | null;
  book_publisher: string;
  book_year: number;
  borrower_name: string;
  borrower_nim: string;
}

interface FineRow {
  id: number;
  user_id: number;
  loan_id: number | null;
  type: FineType;
  amount: number;
  description: string;
  status: FineStatus;
  created_at: string;
  submitted_at: string | null;
  paid_at: string | null;
  method: string | null;
  book_title: string | null;
  loan_status: LoanStatus | null;
}

function mapUser(row: UserRow): User {
  return {
    id: row.id,
    username: row.username,
    role: row.role,
    name: row.name,
    nim: row.nim,
    prodi: row.prodi,
    campus: row.campus,
    createdAt: row.created_at,
  };
}

function mapBook(row: BookRow): Book {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    author: row.author,
    publisher: row.publisher,
    year: row.year,
    type: row.type,
    description: row.description,
    cover: row.cover,
    floor: row.floor,
    shelf: row.shelf,
    stock: row.stock,
    sinta: row.sinta,
    createdAt: row.created_at,
    available: Math.max(0, row.available),
  };
}

function mapLoan(row: LoanRow): Loan {
  return {
    id: row.id,
    userId: row.user_id,
    bookId: row.book_id,
    status: row.status,
    createdAt: row.created_at,
    pickupDeadline: row.pickup_deadline,
    pickedAt: row.picked_at,
    dueAt: row.due_at,
    returnedAt: row.returned_at,
    closedAt: row.closed_at,
    bookTitle: row.book_title,
    bookAuthor: row.book_author,
    bookSlug: row.book_slug,
    bookType: row.book_type,
    bookCover: row.book_cover,
    bookFloor: row.book_floor,
    bookShelf: row.book_shelf,
    bookSinta: row.book_sinta,
    bookPublisher: row.book_publisher,
    bookYear: row.book_year,
    borrowerName: row.borrower_name,
    borrowerNim: row.borrower_nim,
  };
}

function mapFine(row: FineRow): Fine {
  return {
    id: row.id,
    userId: row.user_id,
    loanId: row.loan_id,
    type: row.type,
    amount: row.amount,
    description: row.description,
    status: row.status,
    createdAt: row.created_at,
    submittedAt: row.submitted_at,
    paidAt: row.paid_at,
    method: row.method,
    bookTitle: row.book_title ?? undefined,
    loanStatus: row.loan_status,
  };
}

function seed(db: Database.Database): void {
  const count = db.prepare("SELECT COUNT(*) AS n FROM users").get() as { n: number };
  if (count.n > 0) return;

  const insertUser = db.prepare(`
    INSERT INTO users (username, password, role, name, nim, prodi, campus)
    VALUES (@username, @password, @role, @name, @nim, @prodi, @campus)
  `);
  const insertBook = db.prepare(`
    INSERT INTO books (slug, title, author, publisher, year, type, description,
                       cover, floor, shelf, stock, sinta)
    VALUES (@slug, @title, @author, @publisher, @year, @type, @description,
            @cover, @floor, @shelf, @stock, @sinta)
  `);
  const insertLoan = db.prepare(`
    INSERT INTO loans (user_id, book_id, status, created_at, pickup_deadline,
                       picked_at, due_at, returned_at, closed_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const run = db.transaction(() => {
    for (const user of SEED_USERS) {
      insertUser.run({ ...user, password: hashPassword(user.password) });
    }
    for (const book of SEED_BOOKS) insertBook.run(book);

    const userIds = new Map<string, number>();
    for (const row of db.prepare("SELECT id, username FROM users").all() as Array<{
      id: number;
      username: string;
    }>) {
      userIds.set(row.username, row.id);
    }
    const bookIds = new Map<string, number>();
    for (const row of db.prepare("SELECT id, slug FROM books").all() as Array<{
      id: number;
      slug: string;
    }>) {
      bookIds.set(row.slug, row.id);
    }

    for (const loan of buildSeedLoans()) {
      const userId = userIds.get(loan.username);
      const bookId = bookIds.get(loan.bookSlug);
      if (!userId || !bookId) continue;
      insertLoan.run(
        userId,
        bookId,
        loan.status,
        loan.createdAt,
        loan.pickupDeadline,
        loan.pickedAt,
        loan.dueAt,
        loan.returnedAt,
        loan.closedAt,
      );
    }
  });

  run();
}

function migrateFinesV4(db: Database.Database): void {
  const cols = db.prepare("PRAGMA table_info(fines)").all() as Array<{ name: string }>;
  if (cols.some((c) => c.name === "submitted_at")) return;
  db.pragma("foreign_keys = OFF");
  try {
    db.transaction(() => {
      db.exec(`
        CREATE TABLE fines_v4 (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          loan_id INTEGER REFERENCES loans(id) ON DELETE SET NULL,
          type TEXT NOT NULL CHECK (type IN ('terlambat','rusak','hilang')),
          amount INTEGER NOT NULL DEFAULT 0,
          description TEXT NOT NULL DEFAULT '',
          status TEXT NOT NULL DEFAULT 'unpaid' CHECK (status IN ('unpaid','pending','paid')),
          manual INTEGER NOT NULL DEFAULT 0,
          created_at TEXT NOT NULL,
          submitted_at TEXT,
          paid_at TEXT,
          method TEXT
        );
        INSERT INTO fines_v4
          (id, user_id, loan_id, type, amount, description, status, manual, created_at, submitted_at, paid_at, method)
        SELECT id, user_id, loan_id, type, amount, description, status, manual, created_at, NULL, paid_at, method
        FROM fines;
        DROP TABLE fines;
        ALTER TABLE fines_v4 RENAME TO fines;
        CREATE INDEX IF NOT EXISTS idx_fines_user ON fines(user_id);
      `);
    })();
  } finally {
    db.pragma("foreign_keys = ON");
  }
}

function createDb(): Database.Database {
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  const db = new Database(DB_PATH);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");

  const version = db.pragma("user_version", { simple: true }) as number;
  if (version < 2) {
    db.exec(`
      DROP TABLE IF EXISTS fines;
      DROP TABLE IF EXISTS loans;
      DROP TABLE IF EXISTS books;
      DROP TABLE IF EXISTS users;
    `);
    db.exec(SCHEMA);
  } else {
    db.exec(SCHEMA);
    if (version < 3) {
      const cols = db.prepare("PRAGMA table_info(fines)").all() as Array<{ name: string }>;
      if (!cols.some((c) => c.name === "manual")) {
        db.exec("ALTER TABLE fines ADD COLUMN manual INTEGER NOT NULL DEFAULT 0");
      }
    }
    if (version < 4) {
      migrateFinesV4(db);
    }
  }
  db.pragma(`user_version = ${SCHEMA_VERSION}`);

  seed(db);
  return db;
}

export function getDb(): Database.Database {
  const g = globalThis as typeof globalThis & {
    __perpustakaanDb?: Database.Database;
  };
  if (!g.__perpustakaanDb) g.__perpustakaanDb = createDb();
  return g.__perpustakaanDb;
}

/* ------------------------------------------------------------------ */
/* USERS                                                               */
/* ------------------------------------------------------------------ */

export function getUserByUsername(username: string): UserWithPassword | null {
  const row = getDb()
    .prepare("SELECT * FROM users WHERE lower(username) = lower(?)")
    .get(username.trim()) as UserRow | undefined;
  if (!row) return null;
  return { ...mapUser(row), password: row.password };
}

export function getUserById(id: number): User | null {
  const row = getDb().prepare("SELECT * FROM users WHERE id = ?").get(id) as
    | UserRow
    | undefined;
  return row ? mapUser(row) : null;
}

/* ------------------------------------------------------------------ */
/* BOOKS                                                               */
/* ------------------------------------------------------------------ */

export interface ListBooksOptions {
  q?: string;
  type?: BookType | "semua";
  tersedia?: boolean;
  year?: number | null;
  limit?: number;
}

export function listBooks(options: ListBooksOptions = {}): Book[] {
  const db = getDb();
  const where: string[] = [];
  const params: unknown[] = [];

  if (options.q?.trim()) {
    const like = `%${options.q.trim().toLowerCase()}%`;
    where.push(
      "(lower(b.title) LIKE ? OR lower(b.author) LIKE ? OR lower(b.publisher) LIKE ? OR lower(b.description) LIKE ?)",
    );
    params.push(like, like, like, like);
  }
  if (options.type && options.type !== "semua") {
    where.push("b.type = ?");
    params.push(options.type);
  }
  if (options.year) {
    where.push("b.year = ?");
    params.push(options.year);
  }
  if (options.tersedia) {
    where.push(
      "b.stock > (SELECT COUNT(*) FROM loans l WHERE l.book_id = b.id AND l.status IN ('menunggu','dipinjam')) + ?",
    );
    params.push(MIN_LIBRARY_STOCK);
  }

  const whereClause = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const limitClause = options.limit ? `LIMIT ${Math.max(1, Math.floor(options.limit))}` : "";
  const orderBy = options.type === "jurnal" ? "b.id ASC" : "b.id ASC";

  const rows = db
    .prepare(`${BOOK_SELECT} ${whereClause} ORDER BY ${orderBy} ${limitClause}`)
    .all(...params) as BookRow[];
  return rows.map(mapBook);
}

export function getBook(id: number): Book | null {
  if (!Number.isFinite(id)) return null;
  const row = getDb().prepare(`${BOOK_SELECT} WHERE b.id = ?`).get(id) as
    | BookRow
    | undefined;
  return row ? mapBook(row) : null;
}

export function getBookBySlug(slug: string): Book | null {
  const row = getDb().prepare(`${BOOK_SELECT} WHERE b.slug = ?`).get(slug) as
    | BookRow
    | undefined;
  return row ? mapBook(row) : null;
}

export function listBookYears(): number[] {
  const rows = getDb()
    .prepare(
      "SELECT DISTINCT year FROM books WHERE type = 'buku' AND year > 0 ORDER BY year DESC",
    )
    .all() as Array<{ year: number }>;
  return rows.map((r) => r.year);
}

/* ------------------------------------------------------------------ */
/* LOANS                                                               */
/* ------------------------------------------------------------------ */

function sweepExpiredPickups(db: Database.Database, now = new Date()): void {
  const nowIso = now.toISOString();
  db.prepare(
    `UPDATE loans SET status = 'batal_otomatis', closed_at = ?
     WHERE status = 'menunggu' AND pickup_deadline < ?`,
  ).run(nowIso, nowIso);
}

function materializeOverdueFine(
  db: Database.Database,
  loanId: number,
  bookTitle: string,
  dueAt: string,
  nowMs: number,
): void {
  const due = new Date(dueAt).getTime();
  if (nowMs <= due) return;
  const days = Math.max(1, Math.floor((nowMs - due) / DAY_MS));
  const amount = days * FINE_PER_DAY;
  const description = `Terlambat ${days} hari · ${bookTitle}`;
  const existing = db
    .prepare("SELECT id, status, manual FROM fines WHERE loan_id = ? AND type = 'terlambat'")
    .get(loanId) as
    | { id: number; status: FineStatus; manual: number }
    | undefined;

  if (!existing) {
    db.prepare(
      `INSERT INTO fines (user_id, loan_id, type, amount, description, status, created_at)
       SELECT user_id, id, 'terlambat', ?, ?, 'unpaid', ? FROM loans WHERE id = ?`,
    ).run(amount, description, new Date(nowMs).toISOString(), loanId);
  } else if (existing.status === "unpaid" && existing.manual === 0) {
    db.prepare("UPDATE fines SET amount = ?, description = ? WHERE id = ?").run(
      amount,
      description,
      existing.id,
    );
  }
}

export function sweepExpired(): void {
  sweepExpiredPickups(getDb());
}

export function listLoansForUser(userId: number): Loan[] {
  const db = getDb();
  sweepExpiredPickups(db);
  const rows = db
    .prepare(`${LOAN_SELECT} WHERE l.user_id = ? ORDER BY l.created_at DESC, l.id DESC`)
    .all(userId) as LoanRow[];
  return rows.map(mapLoan);
}

export function getLoanById(loanId: number): Loan | null {
  const row = getDb().prepare(`${LOAN_SELECT} WHERE l.id = ?`).get(loanId) as
    | LoanRow
    | undefined;
  return row ? mapLoan(row) : null;
}

export interface LoanResult {
  ok: boolean;
  message: string;
  loanId?: number;
}

export function createLoan(userId: number, bookId: number): LoanResult {
  const db = getDb();
  sweepExpiredPickups(db);

  const book = getBook(bookId);
  if (!book) return { ok: false, message: "Koleksi tidak ditemukan." };

  const existing = db
    .prepare(
      `SELECT id FROM loans WHERE user_id = ? AND book_id = ?
       AND status IN ('menunggu','dipinjam') LIMIT 1`,
    )
    .get(userId, bookId) as { id: number } | undefined;
  if (existing) {
    return {
      ok: false,
      message: "Kamu masih memiliki peminjaman aktif untuk koleksi ini.",
    };
  }
  const activeLoans = (
    db
      .prepare(
        "SELECT COUNT(*) AS n FROM loans WHERE user_id = ? AND status IN ('menunggu','dipinjam')",
      )
      .get(userId) as { n: number }
  ).n;
  if (activeLoans >= MAX_ACTIVE_LOANS) {
    return {
      ok: false,
      message: `Maksimal ${MAX_ACTIVE_LOANS} buku aktif per pengguna. Kembalikan atau batalkan salah satu pinjaman dulu.`,
    };
  }
  if (book.available <= MIN_LIBRARY_STOCK) {
    return {
      ok: false,
      message:
        book.available === 0
          ? `Stok "${book.title}" sedang habis atau sedang dipinjam.`
          : `Stok "${book.title}" tersisa 1 eksemplar dan tidak dapat dipinjam (disimpan untuk perpustakaan).`,
    };
  }

  const now = new Date();
  const pickupDeadline = nextPickupDeadline(now);
  const dueAt = addDays(now, LOAN_DAYS);
  const result = db
    .prepare(
      `INSERT INTO loans (user_id, book_id, status, created_at, pickup_deadline, due_at)
       VALUES (?, ?, 'menunggu', ?, ?, ?)`,
    )
    .run(
      userId,
      bookId,
      now.toISOString(),
      pickupDeadline.toISOString(),
      dueAt.toISOString(),
    );

  return {
    ok: true,
    message: `Pinjaman "${book.title}" diajukan.`,
    loanId: Number(result.lastInsertRowid),
  };
}

export function cancelLoan(userId: number, loanId: number): LoanResult {
  const db = getDb();
  sweepExpiredPickups(db);
  const loan = getLoanById(loanId);
  if (!loan || loan.userId !== userId) {
    return { ok: false, message: "Data peminjaman tidak ditemukan." };
  }
  if (loan.status === "batal_otomatis") {
    return {
      ok: false,
      message: "Waktu pengambilan sudah lewat, pinjaman dibatalkan otomatis.",
    };
  }
  if (loan.status !== "menunggu") {
    return { ok: false, message: "Pinjaman ini tidak bisa dibatalkan." };
  }
  const nowIso = new Date().toISOString();
  db.prepare(
    "UPDATE loans SET status = 'dibatalkan', closed_at = ? WHERE id = ?",
  ).run(nowIso, loanId);
  return { ok: true, message: `Pinjaman "${loan.bookTitle}" dibatalkan.` };
}

export function reportLoan(
  userId: number,
  loanId: number,
  kind: "rusak" | "hilang",
): LoanResult {
  const db = getDb();
  sweepExpiredPickups(db);
  const loan = getLoanById(loanId);
  if (!loan || loan.userId !== userId) {
    return { ok: false, message: "Data peminjaman tidak ditemukan." };
  }
  if (loan.status !== "dipinjam") {
    return { ok: false, message: "Hanya peminjaman aktif yang bisa dilaporkan." };
  }

  const now = new Date();
  const nowIso = now.toISOString();

  const run = db.transaction(() => {
    materializeOverdueFine(db, loan.id, loan.bookTitle, loan.dueAt, now.getTime());
    db.prepare(
      "UPDATE loans SET status = ?, returned_at = ?, closed_at = ? WHERE id = ?",
    ).run(kind, nowIso, nowIso, loan.id);

    const amount = kind === "hilang" ? FINE_LOST : FINE_DAMAGED;
    const description =
      kind === "hilang"
        ? `Buku hilang · ${loan.bookTitle}`
        : `Buku rusak · ${loan.bookTitle}`;
    db.prepare(
      `INSERT INTO fines (user_id, loan_id, type, amount, description, status, created_at)
       VALUES (?, ?, ?, ?, ?, 'unpaid', ?)`,
    ).run(userId, loan.id, kind, amount, description, nowIso);
  });
  run();

  return {
    ok: true,
    message:
      kind === "hilang"
        ? `Laporan buku hilang diterima. Ganti rugi ditambahkan ke total denda.`
        : `Laporan buku rusak diterima. Biaya perbaikan ditambahkan ke total denda.`,
  };
}

/* ------------------------------------------------------------------ */
/* FINES                                                               */
/* ------------------------------------------------------------------ */

export function syncFines(userId: number): void {
  const db = getDb();
  sweepExpiredPickups(db);
  const nowMs = Date.now();
  const active = db
    .prepare(
      `SELECT l.id, l.due_at, b.title AS book_title
       FROM loans l JOIN books b ON b.id = l.book_id
       WHERE l.user_id = ? AND l.status = 'dipinjam'`,
    )
    .all(userId) as Array<{ id: number; due_at: string; book_title: string }>;

  for (const loan of active) {
    materializeOverdueFine(db, loan.id, loan.book_title, loan.due_at, nowMs);
  }
}

export function listFines(userId: number): Fine[] {
  syncFines(userId);
  const rows = getDb()
    .prepare(
      `${FINE_SELECT} WHERE f.user_id = ?
       ORDER BY CASE f.status WHEN 'unpaid' THEN 0 WHEN 'pending' THEN 1 ELSE 2 END,
                f.created_at DESC, f.id DESC`,
    )
    .all(userId) as FineRow[];
  return rows.map(mapFine);
}

export function fineNeedsReturnedBook(
  loanId: number | null | undefined,
  loanStatus: LoanStatus | null | undefined,
): boolean {
  if (!loanId) return false;
  return loanStatus === "menunggu" || loanStatus === "dipinjam";
}

export function payFines(
  userId: number,
  method: "qris" | "offline",
): { ok: boolean; message: string; amount: number } {
  const db = getDb();
  syncFines(userId);
  const rows = db
    .prepare(
      `SELECT f.id, f.amount, f.loan_id, l.status AS loan_status
       FROM fines f
       LEFT JOIN loans l ON l.id = f.loan_id
       WHERE f.user_id = ? AND f.status = 'unpaid'`,
    )
    .all(userId) as Array<{
    id: number;
    amount: number;
    loan_id: number | null;
    loan_status: LoanStatus | null;
  }>;
  if (rows.length === 0) {
    const pending = db
      .prepare(
        "SELECT COUNT(*) AS n FROM fines WHERE user_id = ? AND status = 'pending'",
      )
      .get(userId) as { n: number };
    if (pending.n > 0) {
      return {
        ok: false,
        message: "Pembayaran denda sedang menunggu verifikasi petugas.",
        amount: 0,
      };
    }
    return { ok: false, message: "Tidak ada denda yang perlu dibayar.", amount: 0 };
  }
  if (rows.some((row) => fineNeedsReturnedBook(row.loan_id, row.loan_status))) {
    return {
      ok: false,
      message:
        "Buku belum dikembalikan. Kembalikan buku terlebih dahulu sebelum melunasi denda.",
      amount: 0,
    };
  }
  const total = rows.reduce((sum, row) => sum + row.amount, 0);
  const nowIso = new Date().toISOString();
  const run = db.transaction(() => {
    db.prepare(
      `UPDATE fines
       SET status = 'pending', submitted_at = ?, paid_at = NULL, method = ?
       WHERE user_id = ? AND status = 'unpaid'`,
    ).run(nowIso, method, userId);
  });
  run();
  const label = method === "qris" ? "QRIS" : "di petugas";
  return {
    ok: true,
    message: `Pembayaran ${label} sebesar Rp ${new Intl.NumberFormat("id-ID").format(total)} diajukan. Menunggu verifikasi petugas.`,
    amount: total,
  };
}

/* ------------------------------------------------------------------ */
/* ADMIN                                                               */
/* ------------------------------------------------------------------ */

export function listAllLoans(): Loan[] {
  const db = getDb();
  sweepExpiredPickups(db);
  const rows = db
    .prepare(`${LOAN_SELECT} ORDER BY l.created_at DESC, l.id DESC`)
    .all() as LoanRow[];
  return rows.map(mapLoan);
}

export function confirmPickup(loanId: number): LoanResult {
  const db = getDb();
  sweepExpiredPickups(db);
  const loan = getLoanById(loanId);
  if (!loan) return { ok: false, message: "Data peminjaman tidak ditemukan." };
  if (loan.status !== "menunggu") {
    return {
      ok: false,
      message:
        loan.status === "batal_otomatis"
          ? "Waktu pengambilan sudah lewat, pinjaman dibatalkan otomatis."
          : "Pinjaman ini tidak sedang menunggu pengambilan.",
    };
  }
  const nowIso = new Date().toISOString();
  db.prepare(
    "UPDATE loans SET status = 'dipinjam', picked_at = ? WHERE id = ?",
  ).run(nowIso, loanId);
  return { ok: true, message: `Pengambilan "${loan.bookTitle}" dikonfirmasi.` };
}

export function markReturned(loanId: number): LoanResult {
  const db = getDb();
  sweepExpiredPickups(db);
  const loan = getLoanById(loanId);
  if (!loan) return { ok: false, message: "Data peminjaman tidak ditemukan." };
  if (loan.status !== "dipinjam") {
    return { ok: false, message: "Hanya peminjaman aktif yang bisa dikembalikan." };
  }
  const now = new Date();
  const nowIso = now.toISOString();
  const run = db.transaction(() => {
    materializeOverdueFine(db, loan.id, loan.bookTitle, loan.dueAt, now.getTime());
    db.prepare(
      "UPDATE loans SET status = 'dikembalikan', returned_at = ?, closed_at = ? WHERE id = ?",
    ).run(nowIso, nowIso, loanId);
  });
  run();
  return { ok: true, message: `"${loan.bookTitle}" ditandai sudah dikembalikan.` };
}

export interface NewBookInput {
  title: string;
  author: string;
  publisher: string;
  year: number;
  type: BookType;
  description: string;
  floor: string;
  shelf: string;
  stock: number;
  sinta: number | null;
}

function uniqueSlug(base: string): string {
  const db = getDb();
  const root = slugify(base) || "koleksi";
  let candidate = root;
  let i = 2;
  while (db.prepare("SELECT 1 FROM books WHERE slug = ?").get(candidate)) {
    candidate = `${root}-${i++}`;
  }
  return candidate;
}

export function addBook(input: NewBookInput): { ok: boolean; message: string; id?: number } {
  const title = input.title.trim();
  const author = input.author.trim();
  if (title.length < 2) return { ok: false, message: "Judul minimal 2 karakter." };
  if (author.length < 2) return { ok: false, message: "Penulis minimal 2 karakter." };

  const result = getDb()
    .prepare(
      `INSERT INTO books (slug, title, author, publisher, year, type, description,
                          floor, shelf, stock, sinta)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      uniqueSlug(title),
      title,
      author,
      input.publisher.trim(),
      Number.isFinite(input.year) ? input.year : 0,
      input.type === "jurnal" ? "jurnal" : "buku",
      input.description.trim(),
      input.floor.trim(),
      input.shelf.trim(),
      Number.isFinite(input.stock) ? Math.max(0, input.stock) : 1,
      input.type === "jurnal" && input.sinta ? input.sinta : null,
    );

  return {
    ok: true,
    message: `"${title}" berhasil ditambahkan ke koleksi.`,
    id: Number(result.lastInsertRowid),
  };
}

export function deleteBook(id: number): { ok: boolean; message: string } {
  const book = getBook(id);
  if (!book) return { ok: false, message: "Koleksi tidak ditemukan." };
  const active = getDb()
    .prepare(
      "SELECT COUNT(*) AS n FROM loans WHERE book_id = ? AND status IN ('menunggu','dipinjam')",
    )
    .get(id) as { n: number };
  if (active.n > 0) {
    return {
      ok: false,
      message: "Tidak bisa dihapus: masih ada peminjaman aktif untuk koleksi ini.",
    };
  }
  getDb().prepare("DELETE FROM books WHERE id = ?").run(id);
  return { ok: true, message: `"${book.title}" dihapus dari koleksi.` };
}

export interface AdminStats {
  titles: number;
  copies: number;
  activeLoans: number;
  waitingPickup: number;
  overdue: number;
  unpaidFines: number;
}

/* ------------------------------------------------------------------ */
/* ADMIN — USERS, LOANS, FINES                                         */
/* ------------------------------------------------------------------ */

export interface AdminUser extends User {
  totalLoans: number;
  activeLoans: number;
  waitingLoans: number;
  overdueLoans: number;
  unpaidFines: number;
}

interface AdminUserRow extends UserRow {
  total_loans: number;
  active_loans: number;
  waiting_loans: number;
  overdue_loans: number;
  unpaid_fines: number;
}

export function listUsersForAdmin(): AdminUser[] {
  const db = getDb();
  sweepExpiredPickups(db);
  const nowIso = new Date().toISOString();
  const rows = db
    .prepare(
      `SELECT u.*,
        (SELECT COUNT(*) FROM loans l WHERE l.user_id = u.id) AS total_loans,
        (SELECT COUNT(*) FROM loans l WHERE l.user_id = u.id AND l.status = 'dipinjam') AS active_loans,
        (SELECT COUNT(*) FROM loans l WHERE l.user_id = u.id AND l.status = 'menunggu') AS waiting_loans,
        (SELECT COUNT(*) FROM loans l WHERE l.user_id = u.id AND l.status = 'dipinjam' AND l.due_at < ?) AS overdue_loans,
        (SELECT COALESCE(SUM(f.amount), 0) FROM fines f WHERE f.user_id = u.id AND f.status IN ('unpaid','pending')) AS unpaid_fines
       FROM users u
       WHERE u.role = 'mahasiswa'
       ORDER BY u.name COLLATE NOCASE ASC, u.id ASC`,
    )
    .all(nowIso) as AdminUserRow[];

  return rows.map((row) => ({
    ...mapUser(row),
    totalLoans: row.total_loans,
    activeLoans: row.active_loans,
    waitingLoans: row.waiting_loans,
    overdueLoans: row.overdue_loans,
    unpaidFines: row.unpaid_fines,
  }));
}

export interface AdminNewUserInput {
  username: string;
  password: string;
  name: string;
  nim: string;
  prodi: string;
  campus: string;
}

export function createUserByAdmin(
  input: AdminNewUserInput,
): { ok: boolean; message: string; id?: number } {
  const db = getDb();
  const username = input.username.trim();
  const name = input.name.trim();
  const nim = input.nim.trim() || username;
  const prodi = input.prodi.trim();
  const campus = input.campus.trim() || "UIN Sunan Kalijaga Yogyakarta";
  const password = input.password;

  if (username.length < 3) {
    return { ok: false, message: "Username/NIM minimal 3 karakter." };
  }
  if (password.length < 4) {
    return { ok: false, message: "Password minimal 4 karakter." };
  }
  if (name.length < 2) {
    return { ok: false, message: "Nama minimal 2 karakter." };
  }
  if (getUserByUsername(username)) {
    return { ok: false, message: `Username/NIM "${username}" sudah terdaftar.` };
  }

  const result = db
    .prepare(
      `INSERT INTO users (username, password, role, name, nim, prodi, campus)
       VALUES (?, ?, 'mahasiswa', ?, ?, ?, ?)`,
    )
    .run(username, hashPassword(password), name, nim, prodi, campus);

  return {
    ok: true,
    message: `Pengguna "${name}" berhasil ditambahkan.`,
    id: Number(result.lastInsertRowid),
  };
}

export interface AdminUpdateUserInput {
  name: string;
  nim: string;
  prodi: string;
  password?: string;
}

export function updateUserByAdmin(
  userId: number,
  input: AdminUpdateUserInput,
): { ok: boolean; message: string } {
  const db = getDb();
  const user = getUserById(userId);
  if (!user) return { ok: false, message: "Pengguna tidak ditemukan." };
  const name = input.name.trim();
  const nim = input.nim.trim();
  const prodi = input.prodi.trim();
  if (name.length < 2) return { ok: false, message: "Nama minimal 2 karakter." };
  if (!nim) return { ok: false, message: "NIM wajib diisi." };
  const password = input.password ?? "";

  if (password.length > 0) {
    if (password.length < 4) {
      return { ok: false, message: "Password minimal 4 karakter." };
    }
    db.prepare(
      "UPDATE users SET name = ?, nim = ?, prodi = ?, password = ? WHERE id = ?",
    ).run(name, nim, prodi, hashPassword(password), userId);
    return { ok: true, message: `Data "${name}" dan password diperbarui.` };
  }

  db.prepare("UPDATE users SET name = ?, nim = ?, prodi = ? WHERE id = ?").run(
    name,
    nim,
    prodi,
    userId,
  );
  return { ok: true, message: `Data "${name}" diperbarui.` };
}

export interface UpdateBookInput extends NewBookInput {
  cover?: string | null;
}

export function updateBookByAdmin(
  bookId: number,
  input: UpdateBookInput,
): { ok: boolean; message: string } {
  const db = getDb();
  const book = getBook(bookId);
  if (!book) return { ok: false, message: "Koleksi tidak ditemukan." };
  const title = input.title.trim();
  const author = input.author.trim();
  if (title.length < 2) return { ok: false, message: "Judul minimal 2 karakter." };
  if (author.length < 2) return { ok: false, message: "Penulis minimal 2 karakter." };
  const year = Number.isFinite(input.year) ? Math.max(0, Math.round(input.year)) : 0;
  const stock = Number.isFinite(input.stock)
    ? Math.max(0, Math.round(input.stock))
    : book.stock;
  const activeCount = (
    getDb()
      .prepare(
        "SELECT COUNT(*) AS n FROM loans WHERE book_id = ? AND status IN ('menunggu','dipinjam')",
      )
      .get(bookId) as { n: number }
  ).n;
  const minStock = activeCount + MIN_LIBRARY_STOCK;
  if (stock < minStock) {
    return {
      ok: false,
      message: `Stok minimal ${minStock} (${activeCount} pinjaman aktif + ${MIN_LIBRARY_STOCK} untuk perpustakaan).`,
    };
  }
  const type: BookType = input.type === "jurnal" ? "jurnal" : "buku";
  const sinta =
    type === "jurnal" && input.sinta && input.sinta > 0
      ? Math.round(input.sinta)
      : null;
  const cover = input.cover === undefined ? book.cover : input.cover ?? "";

  db.prepare(
    `UPDATE books SET title = ?, author = ?, publisher = ?, year = ?, type = ?,
                      description = ?, cover = ?, floor = ?, shelf = ?, stock = ?, sinta = ?
     WHERE id = ?`,
  ).run(
    title,
    author,
    input.publisher.trim(),
    year,
    type,
    input.description.trim(),
    cover,
    input.floor.trim(),
    input.shelf.trim(),
    stock,
    sinta,
    bookId,
  );

  return { ok: true, message: `"${title}" berhasil diperbarui.` };
}

export function listFinesForAdmin(userId: number): Fine[] {
  const db = getDb();
  syncFines(userId);
  const rows = db
    .prepare(
      `${FINE_SELECT} WHERE f.user_id = ?
       ORDER BY CASE f.status WHEN 'unpaid' THEN 0 WHEN 'pending' THEN 1 ELSE 2 END,
                f.created_at DESC, f.id DESC`,
    )
    .all(userId) as FineRow[];
  return rows.map(mapFine);
}

export function adminCreateLoan(
  userId: number,
  bookId: number,
  status: "menunggu" | "dipinjam",
  days: number,
): LoanResult {
  const db = getDb();
  sweepExpiredPickups(db);
  const user = getUserById(userId);
  if (!user || user.role !== "mahasiswa") {
    return { ok: false, message: "Pengguna tidak ditemukan." };
  }
  const book = getBook(bookId);
  if (!book) return { ok: false, message: "Koleksi tidak ditemukan." };

  const existing = db
    .prepare(
      `SELECT id FROM loans WHERE user_id = ? AND book_id = ?
       AND status IN ('menunggu','dipinjam') LIMIT 1`,
    )
    .get(userId, bookId) as { id: number } | undefined;
  if (existing) {
    return {
      ok: false,
      message: "Pengguna masih punya peminjaman aktif untuk koleksi ini.",
    };
  }
  const activeLoans = (
    db
      .prepare(
        "SELECT COUNT(*) AS n FROM loans WHERE user_id = ? AND status IN ('menunggu','dipinjam')",
      )
      .get(userId) as { n: number }
  ).n;
  if (activeLoans >= MAX_ACTIVE_LOANS) {
    return {
      ok: false,
      message: `Maksimal ${MAX_ACTIVE_LOANS} buku aktif per pengguna. Pengguna ini sudah punya ${activeLoans} pinjaman aktif.`,
    };
  }
  if (book.available <= MIN_LIBRARY_STOCK) {
    return {
      ok: false,
      message:
        book.available === 0
          ? `Stok "${book.title}" habis atau sedang dipinjam.`
          : `Stok "${book.title}" tersisa 1 eksemplar dan tidak dapat dipinjam (disimpan untuk perpustakaan).`,
    };
  }

  const safeDays = Number.isFinite(days) ? Math.max(1, Math.min(365, Math.round(days))) : LOAN_DAYS;
  const now = new Date();
  const nowIso = now.toISOString();
  const dueAt = addDays(now, safeDays).toISOString();
  const pickupDeadline = nextPickupDeadline(now).toISOString();
  const direct = status === "dipinjam";

  const result = db
    .prepare(
      `INSERT INTO loans (user_id, book_id, status, created_at, pickup_deadline,
                          picked_at, due_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      userId,
      bookId,
      direct ? "dipinjam" : "menunggu",
      nowIso,
      pickupDeadline,
      direct ? nowIso : null,
      dueAt,
    );

  return {
    ok: true,
    message: direct
      ? `Peminjaman "${book.title}" dibuat untuk ${user.name} (${safeDays} hari).`
      : `Pengajuan pinjam "${book.title}" dibuat untuk ${user.name}.`,
    loanId: Number(result.lastInsertRowid),
  };
}

export function adminCancelLoan(loanId: number): LoanResult {
  const db = getDb();
  sweepExpiredPickups(db);
  const loan = getLoanById(loanId);
  if (!loan) return { ok: false, message: "Data peminjaman tidak ditemukan." };
  if (loan.status !== "menunggu") {
    return { ok: false, message: "Hanya pinjaman yang menunggu pengambilan yang bisa dibatalkan." };
  }
  db.prepare(
    "UPDATE loans SET status = 'dibatalkan', closed_at = ? WHERE id = ?",
  ).run(new Date().toISOString(), loanId);
  return { ok: true, message: `Pinjaman "${loan.bookTitle}" dibatalkan oleh admin.` };
}

export function adminUpdateLoanDays(
  loanId: number,
  value: number,
): LoanResult {
  const db = getDb();
  sweepExpiredPickups(db);
  const loan = getLoanById(loanId);
  if (!loan) return { ok: false, message: "Data peminjaman tidak ditemukan." };
  if (loan.status !== "dipinjam") {
    return { ok: false, message: "Tempo hanya bisa diatur untuk peminjaman aktif." };
  }
  if (!Number.isFinite(value) || Math.abs(value) > 365) {
    return { ok: false, message: "Tempo harus antara -365 dan 365 hari." };
  }
  const v = Math.round(value);
  const nowMs = Date.now();
  const currentDueMs = new Date(loan.dueAt).getTime();
  const wasLate = nowMs > currentDueMs;

  // Belum telat: nilai = sisa hari dari sekarang (negatif = jadi telat).
  // Sudah telat: nilai = jumlah hari telat (negatif = balik jadi meminjam).
  const nextDueMs = wasLate
    ? nowMs - v * DAY_MS
    : nowMs + v * DAY_MS;
  const dueAt = new Date(nextDueMs).toISOString();
  const nowLate = nowMs > nextDueMs;

  const run = db.transaction(() => {
    db.prepare("UPDATE loans SET due_at = ? WHERE id = ?").run(dueAt, loanId);
    if (!nowLate) {
      db.prepare(
        "DELETE FROM fines WHERE loan_id = ? AND type = 'terlambat' AND status = 'unpaid' AND manual = 0",
      ).run(loanId);
    } else {
      materializeOverdueFine(db, loan.id, loan.bookTitle, dueAt, nowMs);
    }
  });
  run();

  let message: string;
  if (nowLate) {
    const late = Math.max(1, Math.floor((nowMs - nextDueMs) / DAY_MS));
    message = `Tempo "${loan.bookTitle}" diatur: telat ${late} hari.`;
  } else {
    const left = Math.max(0, Math.ceil((nextDueMs - nowMs) / DAY_MS));
    message =
      left === 0
        ? `Tempo "${loan.bookTitle}" diatur: jatuh tempo sekarang.`
        : `Tempo "${loan.bookTitle}" diatur: sisa ${left} hari.`;
  }
  return { ok: true, message };
}

export function adminReportLoan(
  loanId: number,
  kind: "rusak" | "hilang",
): LoanResult {
  const db = getDb();
  sweepExpiredPickups(db);
  const loan = getLoanById(loanId);
  if (!loan) return { ok: false, message: "Data peminjaman tidak ditemukan." };
  if (loan.status !== "dipinjam") {
    return { ok: false, message: "Hanya peminjaman aktif yang bisa ditutup rusak/hilang." };
  }
  const now = new Date();
  const nowIso = now.toISOString();
  const run = db.transaction(() => {
    materializeOverdueFine(db, loan.id, loan.bookTitle, loan.dueAt, now.getTime());
    db.prepare(
      "UPDATE loans SET status = ?, returned_at = ?, closed_at = ? WHERE id = ?",
    ).run(kind, nowIso, nowIso, loan.id);
    const amount = kind === "hilang" ? FINE_LOST : FINE_DAMAGED;
    const description =
      kind === "hilang"
        ? `Buku hilang · ${loan.bookTitle}`
        : `Buku rusak · ${loan.bookTitle}`;
    db.prepare(
      `INSERT INTO fines (user_id, loan_id, type, amount, description, status, created_at)
       VALUES (?, ?, ?, ?, ?, 'unpaid', ?)`,
    ).run(loan.userId, loan.id, kind, amount, description, nowIso);
  });
  run();
  return {
    ok: true,
    message:
      kind === "hilang"
        ? `"${loan.bookTitle}" ditandai hilang. Ganti rugi Rp 100.000 ditambahkan.`
        : `"${loan.bookTitle}" ditandai rusak. Biaya perbaikan ditambahkan.`,
  };
}

export function adminAddFine(
  userId: number,
  type: FineType,
  amount: number,
  description: string,
): { ok: boolean; message: string } {
  const user = getUserById(userId);
  if (!user) return { ok: false, message: "Pengguna tidak ditemukan." };
  if (!Number.isFinite(amount) || amount < 0) {
    return { ok: false, message: "Nominal denda tidak valid." };
  }
  const safeType: FineType =
    type === "rusak" || type === "hilang" ? type : "terlambat";
  const desc =
    description.trim() ||
    (safeType === "terlambat"
      ? "Denda keterlambatan"
      : safeType === "hilang"
        ? "Buku hilang"
        : "Buku rusak");
  getDb()
    .prepare(
      `INSERT INTO fines (user_id, loan_id, type, amount, description, status, manual, created_at)
       VALUES (?, NULL, ?, ?, ?, 'unpaid', 1, ?)`,
    )
    .run(userId, safeType, Math.round(amount), desc, new Date().toISOString());
  return {
    ok: true,
    message: `Denda ${new Intl.NumberFormat("id-ID").format(Math.round(amount))} ditambahkan untuk ${user.name}.`,
  };
}

export function adminUpdateFine(
  fineId: number,
  amount: number,
  description: string,
): { ok: boolean; message: string } {
  const db = getDb();
  const row = db
    .prepare("SELECT id, status FROM fines WHERE id = ?")
    .get(fineId) as { id: number; status: FineStatus } | undefined;
  if (!row) return { ok: false, message: "Denda tidak ditemukan." };
  if (row.status === "paid") {
    return { ok: false, message: "Denda yang sudah lunas tidak bisa diubah." };
  }
  if (!Number.isFinite(amount) || amount < 0) {
    return { ok: false, message: "Nominal denda tidak valid." };
  }
  const desc = description.trim();
  if (desc) {
    db.prepare(
      "UPDATE fines SET amount = ?, description = ?, manual = 1 WHERE id = ?",
    ).run(Math.round(amount), desc, fineId);
  } else {
    db.prepare("UPDATE fines SET amount = ?, manual = 1 WHERE id = ?").run(
      Math.round(amount),
      fineId,
    );
  }
  return { ok: true, message: "Denda diperbarui." };
}

export function adminSetFineStatus(
  fineId: number,
  paid: boolean,
): { ok: boolean; message: string } {
  const db = getDb();
  const row = db
    .prepare(
      `SELECT f.id, f.amount, f.status, f.method, f.loan_id, l.status AS loan_status
       FROM fines f
       LEFT JOIN loans l ON l.id = f.loan_id
       WHERE f.id = ?`,
    )
    .get(fineId) as
    | {
        id: number;
        amount: number;
        status: FineStatus;
        method: string | null;
        loan_id: number | null;
        loan_status: LoanStatus | null;
      }
    | undefined;
  if (!row) return { ok: false, message: "Denda tidak ditemukan." };
  if (paid) {
    if (row.status === "paid") {
      return { ok: true, message: "Denda sudah berstatus lunas." };
    }
    if (fineNeedsReturnedBook(row.loan_id, row.loan_status)) {
      return {
        ok: false,
        message:
          "Buku belum dikembalikan. Denda hanya bisa diverifikasi lunas setelah buku dikembalikan.",
      };
    }
    const method =
      row.status === "pending" ? (row.method ?? "petugas") : "admin";
    const nowIso = new Date().toISOString();
    db.prepare(
      `UPDATE fines
       SET status = 'paid', paid_at = ?, method = ?,
           submitted_at = COALESCE(submitted_at, ?)
       WHERE id = ?`,
    ).run(nowIso, method, nowIso, fineId);
    return {
      ok: true,
      message:
        row.status === "pending"
          ? `Pembayaran denda Rp ${new Intl.NumberFormat("id-ID").format(row.amount)} diverifikasi lunas.`
          : `Denda Rp ${new Intl.NumberFormat("id-ID").format(row.amount)} ditandai lunas.`,
    };
  }
  if (row.status === "unpaid") {
    return { ok: true, message: "Status denda sudah belum lunas." };
  }
  db.prepare(
    "UPDATE fines SET status = 'unpaid', submitted_at = NULL, paid_at = NULL, method = NULL WHERE id = ?",
  ).run(fineId);
  return {
    ok: true,
    message:
      row.status === "pending"
        ? "Verifikasi pembayaran ditolak. Denda kembali berstatus belum lunas."
        : "Status denda dikembalikan menjadi belum lunas.",
  };
}

export function adminDeleteFine(fineId: number): { ok: boolean; message: string } {
  const db = getDb();
  const row = db
    .prepare("SELECT id, description FROM fines WHERE id = ?")
    .get(fineId) as { id: number; description: string } | undefined;
  if (!row) return { ok: false, message: "Denda tidak ditemukan." };
  db.prepare("DELETE FROM fines WHERE id = ?").run(fineId);
  return { ok: true, message: "Denda dihapus." };
}

export function adminAddStock(
  bookId: number,
  delta: number,
): { ok: boolean; message: string } {
  const book = getBook(bookId);
  if (!book) return { ok: false, message: "Koleksi tidak ditemukan." };
  if (!Number.isFinite(delta) || delta <= 0 || delta > 1000) {
    return { ok: false, message: "Jumlah stok yang ditambah harus 1–1000." };
  }
  const add = Math.max(1, Math.round(delta));
  getDb()
    .prepare("UPDATE books SET stock = stock + ? WHERE id = ?")
    .run(add, bookId);
  return {
    ok: true,
    message: `Stok "${book.title}" ditambah ${add}. Total ${book.stock + add} eksemplar.`,
  };
}

export function getAdminStats(): AdminStats {
  const db = getDb();
  sweepExpiredPickups(db);
  const books = db
    .prepare("SELECT COUNT(*) AS titles, COALESCE(SUM(stock), 0) AS copies FROM books")
    .get() as { titles: number; copies: number };
  const active = db
    .prepare("SELECT COUNT(*) AS n FROM loans WHERE status = 'dipinjam'")
    .get() as { n: number };
  const waiting = db
    .prepare("SELECT COUNT(*) AS n FROM loans WHERE status = 'menunggu'")
    .get() as { n: number };
  const nowIso = new Date().toISOString();
  const overdue = db
    .prepare(
      "SELECT COUNT(*) AS n FROM loans WHERE status = 'dipinjam' AND due_at < ?",
    )
    .get(nowIso) as { n: number };
  const fines = db
    .prepare("SELECT COALESCE(SUM(amount), 0) AS total FROM fines WHERE status IN ('unpaid','pending')")
    .get() as { total: number };
  return {
    titles: books.titles,
    copies: books.copies,
    activeLoans: active.n,
    waitingPickup: waiting.n,
    overdue: overdue.n,
    unpaidFines: fines.total,
  };
}
