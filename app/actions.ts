"use server";

import fs from "node:fs/promises";
import path from "node:path";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createSession, destroySession, getSessionUser } from "@/lib/auth";
import {
  addBook,
  adminAddFine,
  adminAddStock,
  adminCancelLoan,
  adminCreateLoan,
  adminDeleteFine,
  adminReportLoan,
  adminSetFineStatus,
  adminUpdateFine,
  adminUpdateLoanDays,
  cancelLoan,
  confirmPickup,
  createLoan,
  createUserByAdmin,
  deleteBook,
  getUserByUsername,
  markReturned,
  payFines,
  reportLoan,
  updateBookByAdmin,
  updateUserByAdmin,
} from "@/lib/db";
import type { FineType } from "@/lib/types";
import { verifyPassword } from "@/lib/password";
import type { ActionState } from "@/lib/types";

function safeNext(next: string): string | null {
  if (next && next.startsWith("/") && !next.startsWith("//")) return next;
  return null;
}

export async function loginAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const username = String(formData.get("username") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const next = String(formData.get("next") ?? "");

  if (!username || !password) {
    return { ok: false, message: "Username dan password wajib diisi." };
  }

  const user = getUserByUsername(username);
  if (!user || !verifyPassword(password, user.password)) {
    return { ok: false, message: "Username atau password salah. Coba lagi." };
  }

  await createSession(user.id);

  const target = safeNext(next) ?? (user.role === "admin" ? "/admin" : "/");
  redirect(target);
}

export async function logoutAction(): Promise<void> {
  await destroySession();
  redirect("/login");
}

export async function borrowAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const bookId = Number(formData.get("bookId"));
  const user = await getSessionUser();
  if (!user) {
    redirect(`/login?next=${encodeURIComponent(`/katalog/${bookId}`)}`);
  }
  if (user.role === "admin") {
    return { ok: false, message: "Akun admin tidak dapat meminjam koleksi." };
  }
  if (!Number.isFinite(bookId) || bookId <= 0) {
    return { ok: false, message: "Koleksi tidak valid." };
  }

  const result = createLoan(user.id, bookId);
  if (result.ok) {
    revalidatePath("/");
    revalidatePath("/pencarian");
    revalidatePath(`/katalog/${bookId}`);
    revalidatePath("/pesan");
    redirect("/pesan");
  }
  return { ok: false, message: result.message };
}

function revalidateLibrary(): void {
  revalidatePath("/");
  revalidatePath("/pencarian");
  revalidatePath("/pesan");
  revalidatePath("/profil");
  revalidatePath("/katalog", "layout");
}

export async function cancelLoanAction(formData: FormData): Promise<void> {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  const loanId = Number(formData.get("loanId"));
  if (Number.isFinite(loanId) && loanId > 0) {
    cancelLoan(user.id, loanId);
  }
  revalidateLibrary();
  redirect("/pesan");
}

export async function reportLoanAction(formData: FormData): Promise<void> {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  const loanId = Number(formData.get("loanId"));
  const kind = formData.get("kind") === "hilang" ? "hilang" : "rusak";
  if (Number.isFinite(loanId) && loanId > 0) {
    reportLoan(user.id, loanId, kind);
  }
  revalidateLibrary();
  redirect("/pesan");
}

export async function payFinesAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  const method = formData.get("method") === "offline" ? "offline" : "qris";
  const result = payFines(user.id, method);
  if (result.ok) {
    revalidatePath("/profil");
    revalidatePath("/pesan");
    revalidatePath("/");
  }
  return { ok: result.ok, message: result.message };
}

/* ------------------------------------------------------------------ */
/* ADMIN                                                               */
/* ------------------------------------------------------------------ */

async function ensureAdmin(): Promise<void> {
  const user = await getSessionUser();
  if (!user) redirect("/login?next=/admin");
  if (user.role !== "admin") redirect("/");
}

function adminRedirect(
  result: { ok: boolean; message: string },
  userId?: number,
): never {
  revalidatePath("/admin");
  revalidatePath("/");
  revalidatePath("/pencarian");
  revalidatePath("/pesan");
  revalidatePath("/profil");
  const params = new URLSearchParams({
    pesan: result.message,
    status: result.ok ? "ok" : "err",
  });
  if (userId && Number.isFinite(userId) && userId > 0) {
    params.set("user", String(userId));
  }
  redirect(`/admin?${params.toString()}`);
}

function returnUserId(formData: FormData): number | undefined {
  const raw = Number(formData.get("returnUserId"));
  return Number.isFinite(raw) && raw > 0 ? raw : undefined;
}

export async function confirmPickupAction(formData: FormData): Promise<void> {
  await ensureAdmin();
  const loanId = Number(formData.get("loanId"));
  const result = Number.isFinite(loanId)
    ? confirmPickup(loanId)
    : { ok: false, message: "Data peminjaman tidak valid." };
  adminRedirect(result, returnUserId(formData));
}

export async function markReturnedAction(formData: FormData): Promise<void> {
  await ensureAdmin();
  const loanId = Number(formData.get("loanId"));
  const result = Number.isFinite(loanId)
    ? markReturned(loanId)
    : { ok: false, message: "Data peminjaman tidak valid." };
  adminRedirect(result, returnUserId(formData));
}

export async function addBookAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await ensureAdmin();
  const sintaRaw = Number(formData.get("sinta") ?? 0);
  const result = addBook({
    title: String(formData.get("title") ?? ""),
    author: String(formData.get("author") ?? ""),
    publisher: String(formData.get("publisher") ?? ""),
    year: Number(formData.get("year") ?? 0),
    type: formData.get("type") === "jurnal" ? "jurnal" : "buku",
    description: String(formData.get("description") ?? ""),
    floor: String(formData.get("floor") ?? ""),
    shelf: String(formData.get("shelf") ?? ""),
    stock: Number(formData.get("stock") ?? 1),
    sinta: Number.isFinite(sintaRaw) && sintaRaw > 0 ? sintaRaw : null,
  });
  if (result.ok) {
    revalidatePath("/admin");
    revalidatePath("/");
    revalidatePath("/pencarian");
  }
  return { ok: result.ok, message: result.message };
}

export async function deleteBookAction(formData: FormData): Promise<void> {
  await ensureAdmin();
  const bookId = Number(formData.get("bookId"));
  const result = Number.isFinite(bookId)
    ? deleteBook(bookId)
    : { ok: false, message: "Koleksi tidak valid." };
  revalidatePath("/admin");
  revalidatePath("/");
  revalidatePath("/pencarian");
  const params = new URLSearchParams({
    pesan: result.message,
    status: result.ok ? "ok" : "err",
  });
  redirect(`/admin?${params.toString()}`);
}

export async function addUserAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await ensureAdmin();
  const result = createUserByAdmin({
    username: String(formData.get("username") ?? ""),
    password: String(formData.get("password") ?? ""),
    name: String(formData.get("name") ?? ""),
    nim: String(formData.get("nim") ?? ""),
    prodi: String(formData.get("prodi") ?? ""),
    campus: String(formData.get("campus") ?? ""),
  });
  if (result.ok) {
    revalidatePath("/admin");
    revalidatePath("/");
  }
  return { ok: result.ok, message: result.message };
}

export async function adminCreateLoanAction(formData: FormData): Promise<void> {
  await ensureAdmin();
  const userId = returnUserId(formData);
  const bookId = Number(formData.get("bookId"));
  const mode = formData.get("mode") === "dipinjam" ? "dipinjam" : "menunggu";
  const days = Number(formData.get("days") ?? 5);
  const result =
    userId && Number.isFinite(bookId) && bookId > 0
      ? adminCreateLoan(userId, bookId, mode, days)
      : { ok: false, message: "Data peminjaman tidak valid." };
  adminRedirect(result, userId);
}

export async function adminCancelLoanAction(formData: FormData): Promise<void> {
  await ensureAdmin();
  const loanId = Number(formData.get("loanId"));
  const result = Number.isFinite(loanId)
    ? adminCancelLoan(loanId)
    : { ok: false, message: "Data peminjaman tidak valid." };
  adminRedirect(result, returnUserId(formData));
}

export async function adminUpdateLoanDaysAction(formData: FormData): Promise<void> {
  await ensureAdmin();
  const loanId = Number(formData.get("loanId"));
  const days = Number(formData.get("days"));
  const result = Number.isFinite(loanId)
    ? adminUpdateLoanDays(loanId, days)
    : { ok: false, message: "Data peminjaman tidak valid." };
  adminRedirect(result, returnUserId(formData));
}

export async function adminReportLoanAction(formData: FormData): Promise<void> {
  await ensureAdmin();
  const loanId = Number(formData.get("loanId"));
  const kind = formData.get("kind") === "hilang" ? "hilang" : "rusak";
  const result = Number.isFinite(loanId)
    ? adminReportLoan(loanId, kind)
    : { ok: false, message: "Data peminjaman tidak valid." };
  adminRedirect(result, returnUserId(formData));
}

export async function adminAddFineAction(formData: FormData): Promise<void> {
  await ensureAdmin();
  const userId = returnUserId(formData);
  const typeRaw = String(formData.get("type") ?? "terlambat");
  const type: FineType =
    typeRaw === "rusak" || typeRaw === "hilang" ? typeRaw : "terlambat";
  const amount = Number(formData.get("amount"));
  const result = userId
    ? adminAddFine(userId, type, amount, String(formData.get("description") ?? ""))
    : { ok: false, message: "Pengguna tidak valid." };
  adminRedirect(result, userId);
}

export async function adminUpdateFineAction(formData: FormData): Promise<void> {
  await ensureAdmin();
  const fineId = Number(formData.get("fineId"));
  const amount = Number(formData.get("amount"));
  const result = Number.isFinite(fineId)
    ? adminUpdateFine(fineId, amount, String(formData.get("description") ?? ""))
    : { ok: false, message: "Denda tidak valid." };
  adminRedirect(result, returnUserId(formData));
}

export async function adminSetFineStatusAction(formData: FormData): Promise<void> {
  await ensureAdmin();
  const fineId = Number(formData.get("fineId"));
  const paid = formData.get("paid") === "1";
  const result = Number.isFinite(fineId)
    ? adminSetFineStatus(fineId, paid)
    : { ok: false, message: "Denda tidak valid." };
  adminRedirect(result, returnUserId(formData));
}

export async function adminDeleteFineAction(formData: FormData): Promise<void> {
  await ensureAdmin();
  const fineId = Number(formData.get("fineId"));
  const result = Number.isFinite(fineId)
    ? adminDeleteFine(fineId)
    : { ok: false, message: "Denda tidak valid." };
  adminRedirect(result, returnUserId(formData));
}


export async function adminUpdateUserAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await ensureAdmin();
  const userId = Number(formData.get("userId"));
  if (!Number.isFinite(userId) || userId <= 0) {
    return { ok: false, message: "Pengguna tidak valid." };
  }
  const result = updateUserByAdmin(userId, {
    name: String(formData.get("name") ?? ""),
    nim: String(formData.get("nim") ?? ""),
    prodi: String(formData.get("prodi") ?? ""),
    password: String(formData.get("password") ?? ""),
  });
  if (result.ok) {
    revalidatePath("/admin");
    revalidatePath("/");
    revalidatePath("/profil");
  }
  return result;
}

const COVER_MIME: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
};

export async function adminUpdateBookAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await ensureAdmin();
  const bookId = Number(formData.get("bookId"));
  if (!Number.isFinite(bookId) || bookId <= 0) {
    return { ok: false, message: "Koleksi tidak valid." };
  }

  const removeCover = formData.get("removeCover") === "1";
  let cover: string | undefined = undefined;
  if (removeCover) cover = "";

  const coverFile = formData.get("coverFile");
  if (coverFile instanceof File && coverFile.size > 0) {
    if (coverFile.size > 5 * 1024 * 1024) {
      return { ok: false, message: "Ukuran sampul maksimal 5 MB." };
    }
    const ext =
      COVER_MIME[coverFile.type] ??
      (coverFile.name.split(".").pop() ?? "").toLowerCase();
    if (!["jpg", "jpeg", "png", "webp", "avif"].includes(ext)) {
      return { ok: false, message: "Format sampul harus JPG, PNG, WebP, atau AVIF." };
    }
    const normalizedExt = ext === "jpeg" ? "jpg" : ext;
    const fileName = `custom-${bookId}-${Date.now()}.${normalizedExt}`;
    const dir = path.join(process.cwd(), "public", "covers");
    try {
      await fs.mkdir(dir, { recursive: true });
      const buffer = Buffer.from(await coverFile.arrayBuffer());
      await fs.writeFile(path.join(dir, fileName), buffer);
      cover = `/covers/${fileName}`;
    } catch {
      return { ok: false, message: "Gagal menyimpan file sampul." };
    }
  }

  const sintaRaw = Number(formData.get("sinta") ?? 0);
  const result = updateBookByAdmin(bookId, {
    title: String(formData.get("title") ?? ""),
    author: String(formData.get("author") ?? ""),
    publisher: String(formData.get("publisher") ?? ""),
    year: Number(formData.get("year") ?? 0),
    type: formData.get("type") === "jurnal" ? "jurnal" : "buku",
    description: String(formData.get("description") ?? ""),
    floor: String(formData.get("floor") ?? ""),
    shelf: String(formData.get("shelf") ?? ""),
    stock: Number(formData.get("stock") ?? 1),
    sinta: Number.isFinite(sintaRaw) && sintaRaw > 0 ? sintaRaw : null,
    cover,
  });
  if (result.ok) {
    revalidatePath("/admin");
    revalidatePath("/");
    revalidatePath("/pencarian");
    revalidatePath(`/katalog/${bookId}`);
  }
  return result;
}


export async function adminAddStockAction(formData: FormData): Promise<void> {
  await ensureAdmin();
  const bookId = Number(formData.get("bookId"));
  const delta = Number(formData.get("delta") ?? 1);
  const result = Number.isFinite(bookId)
    ? adminAddStock(bookId, delta)
    : { ok: false, message: "Koleksi tidak valid." };
  adminRedirect(result, returnUserId(formData));
}
