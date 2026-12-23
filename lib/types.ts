export type BookType = "buku" | "jurnal";

export type UserRole = "mahasiswa" | "admin";

export type LoanStatus =
  | "menunggu"
  | "dipinjam"
  | "dibatalkan"
  | "batal_otomatis"
  | "dikembalikan"
  | "rusak"
  | "hilang";

export type FineType = "terlambat" | "rusak" | "hilang";

export type FineStatus = "unpaid" | "pending" | "paid";

export interface User {
  id: number;
  username: string;
  role: UserRole;
  name: string;
  nim: string;
  prodi: string;
  campus: string;
  createdAt: string;
}

export interface Book {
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
  createdAt: string;
  available: number;
}

export interface Loan {
  id: number;
  userId: number;
  bookId: number;
  status: LoanStatus;
  createdAt: string;
  pickupDeadline: string;
  pickedAt: string | null;
  dueAt: string;
  returnedAt: string | null;
  closedAt: string | null;
  bookTitle: string;
  bookAuthor: string;
  bookSlug: string;
  bookType: BookType;
  bookCover: string;
  bookFloor: string;
  bookShelf: string;
  bookSinta: number | null;
  bookPublisher: string;
  bookYear: number;
  borrowerName?: string;
  borrowerNim?: string;
}

export interface Fine {
  id: number;
  userId: number;
  loanId: number | null;
  type: FineType;
  amount: number;
  description: string;
  status: FineStatus;
  createdAt: string;
  submittedAt: string | null;
  paidAt: string | null;
  method: string | null;
  bookTitle?: string;
  loanStatus?: LoanStatus | null;
}

export interface ActionState {
  ok: boolean;
  message: string;
}
