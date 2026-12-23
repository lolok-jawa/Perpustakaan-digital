import type { Metadata } from "next";
import Link from "next/link";
import {
  AlertCircle,
  BookCopy,
  CheckCircle2,
  Clock,
  Database,
  ExternalLink,
  LogOut,
  Receipt,
  Trash2,
  Undo2,
  UserPlus,
  Users,
} from "lucide-react";
import AdminAddBookForm from "@/components/AdminAddBookForm";
import AdminAddUserForm from "@/components/AdminAddUserForm";
import AdminEditBookButton from "@/components/AdminEditBookButton";
import AdminEditUserButton from "@/components/AdminEditUserButton";
import {
  adminAddFineAction,
  adminAddStockAction,
  adminCancelLoanAction,
  adminCreateLoanAction,
  adminDeleteFineAction,
  adminReportLoanAction,
  adminSetFineStatusAction,
  adminUpdateFineAction,
  adminUpdateLoanDaysAction,
  confirmPickupAction,
  deleteBookAction,
  logoutAction,
  markReturnedAction,
} from "@/app/actions";
import { requireAdmin } from "@/lib/auth";
import { resolveCover } from "@/lib/covers";
import {
  getAdminStats,
  listBooks,
  listFinesForAdmin,
  listLoansForUser,
  listUsersForAdmin,
} from "@/lib/db";
import {
  DAY_MS,
  cn,
  formatDateShort,
  formatRupiah,
  lateDays,
} from "@/lib/format";
import type { Fine, Loan } from "@/lib/types";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Panel Admin",
};

type Search = Record<string, string | string[] | undefined>;

function pick(value: string | string[] | undefined): string {
  return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
}

function loanBadge(loan: Loan): { label: string; className: string } {
  if (loan.status === "menunggu") {
    return { label: "Menunggu diambil", className: "bg-amber-bg text-amber-fg" };
  }
  if (loan.status === "dipinjam") {
    const days = lateDays(loan.dueAt);
    if (days > 0) {
      return {
        label: `Terlambat ${days} hari`,
        className: "bg-maroon-soft text-maroon",
      };
    }
    return { label: "Sedang dipinjam", className: "bg-green-bg text-green-fg" };
  }
  if (loan.status === "batal_otomatis") {
    return { label: "Batal otomatis", className: "bg-maroon-soft text-maroon" };
  }
  if (loan.status === "dibatalkan") {
    return { label: "Dibatalkan", className: "bg-maroon-soft text-maroon" };
  }
  if (loan.status === "dikembalikan") {
    return { label: "Dikembalikan", className: "bg-blue-bg text-blue-fg" };
  }
  return {
    label: loan.status === "rusak" ? "Rusak" : "Hilang",
    className: "bg-maroon-soft text-maroon",
  };
}

const smallInput =
  "h-9 w-full rounded-lg border border-maroon/15 bg-cream/60 px-2.5 text-xs text-ink outline-none transition-colors focus:border-maroon/50 focus:bg-white";

function fineTypeLabel(type: Fine["type"]): string {
  if (type === "rusak") return "Buku rusak";
  if (type === "hilang") return "Buku hilang";
  return "Terlambat";
}

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<Search>;
}) {
  await requireAdmin();
  const sp = await searchParams;
  const pesan = pick(sp.pesan);
  const status = pick(sp.status);
  const selectedRaw = Number(pick(sp.user));
  const selectedId =
    Number.isFinite(selectedRaw) && selectedRaw > 0 ? selectedRaw : null;

  const stats = getAdminStats();
  const users = listUsersForAdmin();
  const books = listBooks();

  const selected = selectedId
    ? users.find((user) => user.id === selectedId) ?? null
    : null;
  const loans = selected ? listLoansForUser(selected.id) : [];
  const fines = selected ? listFinesForAdmin(selected.id) : [];

  const summary = [
    { label: "Judul koleksi", value: String(stats.titles) },
    { label: "Eksemplar", value: String(stats.copies) },
    { label: "Pengguna", value: String(users.length) },
    { label: "Menunggu diambil", value: String(stats.waitingPickup) },
    {
      label: "Sedang dipinjam",
      value: `${stats.activeLoans}${stats.overdue > 0 ? ` · ${stats.overdue} telat` : ""}`,
    },
    { label: "Denda belum lunas", value: formatRupiah(stats.unpaidFines) },
  ];

  const availableBooks = books.filter((book) => book.available > 1);

  return (
    <div className="mx-auto min-h-screen w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
      <header className="rounded-[28px] bg-maroon px-6 py-7 text-white shadow-[0_20px_40px_-24px_rgba(158,43,37,0.9)]">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-white/65">
              Perpustakaan UIN Suka
            </p>
            <h1 className="mt-1.5 text-[28px] font-bold tracking-tight">
              Panel Admin
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-white/75">
              Pilih pengguna untuk mengatur pinjaman, tempo, dan denda. Kelola
              juga koleksi buku serta jurnal perpustakaan.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2.5 text-sm font-semibold text-maroon transition-colors hover:bg-cream"
            >
              <ExternalLink className="h-4 w-4" />
              Buka aplikasi
            </Link>
            <form action={logoutAction}>
              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-full border border-white/40 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-white/10"
              >
                <LogOut className="h-4 w-4" />
                Keluar
              </button>
            </form>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
          {summary.map((item) => (
            <div
              key={item.label}
              className="rounded-2xl border border-white/15 bg-white/10 px-4 py-3"
            >
              <p className="text-[11px] font-medium uppercase tracking-[0.1em] text-white/65">
                {item.label}
              </p>
              <p className="mt-0.5 text-[19px] font-bold leading-tight">{item.value}</p>
            </div>
          ))}
        </div>
      </header>

      {pesan && (
        <div
          role="status"
          className={cn(
            "mt-5 flex items-start gap-2.5 rounded-2xl border px-4 py-3.5 text-sm",
            status === "ok"
              ? "border-green-fg/25 bg-green-bg text-green-fg"
              : "border-maroon/25 bg-maroon-soft text-maroon",
          )}
        >
          {status === "ok" ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          ) : (
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          )}
          <span>{pesan}</span>
        </div>
      )}

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="min-w-0 space-y-6">
          {/* PENGGUNA */}
          <section className="overflow-hidden rounded-[24px] border border-line bg-white shadow-[0_10px_28px_-24px_rgba(60,40,20,0.5)]">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-maroon-soft text-maroon">
                  <Users className="h-4 w-4" />
                </span>
                <div>
                  <h2 className="text-[17px] font-bold text-ink">Pengguna</h2>
                  <p className="text-xs text-muted">
                    Pilih pengguna untuk melihat pinjaman dan dendanya.
                  </p>
                </div>
              </div>
              {selected && (
                <Link
                  href="/admin"
                  className="rounded-full border border-line px-3.5 py-1.5 text-xs font-semibold text-muted transition-colors hover:border-maroon hover:text-maroon"
                >
                  Tutup detail
                </Link>
              )}
            </div>

            <ul className="grid gap-2.5 p-4 sm:grid-cols-2">
              {users.map((user) => {
                const active = selected?.id === user.id;
                return (
                  <li key={user.id}>
                    <Link
                      href={`/admin?user=${user.id}`}
                      className={cn(
                        "block rounded-2xl border p-3.5 transition-colors",
                        active
                          ? "border-maroon bg-maroon-soft/50 ring-1 ring-maroon/30"
                          : "border-line bg-cream/40 hover:border-maroon/40 hover:bg-cream",
                      )}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate text-[14px] font-bold text-ink">
                            {user.name}
                          </p>
                          <p className="mt-0.5 truncate text-[11px] text-muted">
                            {user.nim} · {user.prodi || "-"}
                          </p>
                        </div>
                        {active && (
                          <span className="shrink-0 rounded-full bg-maroon px-2 py-0.5 text-[10px] font-bold text-white">
                            Dipilih
                          </span>
                        )}
                      </div>
                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold text-ink/75">
                          {user.activeLoans} aktif
                        </span>
                        {user.waitingLoans > 0 && (
                          <span className="rounded-full bg-amber-bg px-2 py-0.5 text-[10px] font-semibold text-amber-fg">
                            {user.waitingLoans} menunggu
                          </span>
                        )}
                        {user.overdueLoans > 0 && (
                          <span className="rounded-full bg-maroon-soft px-2 py-0.5 text-[10px] font-semibold text-maroon">
                            {user.overdueLoans} telat
                          </span>
                        )}
                        {user.unpaidFines > 0 ? (
                          <span className="rounded-full bg-maroon-soft px-2 py-0.5 text-[10px] font-semibold text-maroon">
                            Denda {formatRupiah(user.unpaidFines)}
                          </span>
                        ) : (
                          <span className="rounded-full bg-green-bg px-2 py-0.5 text-[10px] font-semibold text-green-fg">
                            Tanpa denda
                          </span>
                        )}
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>

            <details className="border-t border-line px-5 py-4">
              <summary className="flex cursor-pointer list-none items-center gap-2 text-sm font-bold text-maroon">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-maroon-soft">
                  <UserPlus className="h-4 w-4" />
                </span>
                Tambah user baru
                <span className="ml-auto text-xs font-medium text-muted">
                  klik untuk buka
                </span>
              </summary>
              <div className="mt-4 rounded-2xl border border-line bg-cream/40 p-4">
                <AdminAddUserForm />
              </div>
            </details>
          </section>

          {/* DETAIL PENGGUNA */}
          {selected ? (
            <>
              <section className="overflow-hidden rounded-[24px] border border-line bg-white shadow-[0_10px_28px_-24px_rgba(60,40,20,0.5)]">
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-line px-5 py-4">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-maroon text-lg font-bold text-white">
                      {selected.name.charAt(0).toUpperCase()}
                    </span>
                    <div className="min-w-0">
                      <h2 className="truncate text-[18px] font-bold text-ink">
                        {selected.name}
                      </h2>
                      <p className="text-xs text-muted">
                        {selected.nim} · {selected.prodi || "-"} · {selected.campus || "-"}
                      </p>
                      <p className="mt-0.5 text-[11px] text-muted">
                        Username login:{" "}
                        <span className="font-semibold text-ink/80">
                          {selected.username}
                        </span>
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <AdminEditUserButton
                      user={{
                        id: selected.id,
                        username: selected.username,
                        name: selected.name,
                        nim: selected.nim,
                        prodi: selected.prodi,
                      }}
                    />
                    <span className="rounded-full bg-cream px-3 py-1.5 text-[12px] font-semibold text-ink/75">
                      {selected.activeLoans} aktif
                    </span>
                    <span className="rounded-full bg-amber-bg px-3 py-1.5 text-[12px] font-semibold text-amber-fg">
                      {selected.waitingLoans} menunggu
                    </span>
                    <span
                      className={cn(
                        "rounded-full px-3 py-1.5 text-[12px] font-semibold",
                        selected.unpaidFines > 0
                          ? "bg-maroon-soft text-maroon"
                          : "bg-green-bg text-green-fg",
                      )}
                    >
                      {selected.unpaidFines > 0
                        ? `Denda ${formatRupiah(selected.unpaidFines)}`
                        : "Tanpa denda"}
                    </span>
                  </div>
                </div>

                {/* BUAT PINJAMAN */}
                <div className="border-b border-line px-5 py-4">
                  <h3 className="flex items-center gap-2 text-[15px] font-bold text-ink">
                    <Clock className="h-4 w-4 text-maroon" />
                    Buat peminjaman untuk pengguna ini
                  </h3>
                  <form
                    action={adminCreateLoanAction}
                    className="mt-3 grid gap-2.5 sm:grid-cols-[minmax(0,1fr)_150px_90px_auto]"
                  >
                    <input type="hidden" name="returnUserId" value={selected.id} />
                    <select
                      name="bookId"
                      required
                      defaultValue=""
                      aria-label="Pilih koleksi"
                      className={`${smallInput} h-10 text-sm`}
                    >
                      <option value="" disabled>
                        Pilih koleksi tersedia…
                      </option>
                      {availableBooks.map((book) => (
                        <option key={book.id} value={book.id}>
                          {book.title} ({book.available}/{book.stock})
                        </option>
                      ))}
                    </select>
                    <select
                      name="mode"
                      defaultValue="dipinjam"
                      aria-label="Status pinjaman"
                      className={`${smallInput} h-10 text-sm`}
                    >
                      <option value="dipinjam">Langsung dipinjam</option>
                      <option value="menunggu">Menunggu diambil</option>
                    </select>
                    <input
                      name="days"
                      type="number"
                      min={1}
                      max={365}
                      defaultValue={5}
                      aria-label="Lama pinjam (hari)"
                      title="Lama pinjam (hari)"
                      className={`${smallInput} h-10 text-sm`}
                    />
                    <button
                      type="submit"
                      className="h-10 rounded-xl bg-maroon px-4 text-sm font-semibold text-white transition-colors hover:bg-maroon-dark"
                    >
                      Buat pinjaman
                    </button>
                  </form>
                  <p className="mt-2 text-[11px] text-muted">
                    Langsung dipinjam = petugas menyerahkan buku sekarang (tempo =
                    hari ini + lama pinjam). Menunggu diambil = batas ambil 17.00 WIB.
                  </p>
                </div>

                {/* DAFTAR PINJAMAN */}
                <div className="border-b border-line px-5 py-4">
                  <h3 className="text-[15px] font-bold text-ink">
                    Peminjaman ({loans.length})
                  </h3>
                  {loans.length === 0 ? (
                    <p className="mt-2 rounded-xl bg-cream/60 px-3.5 py-3 text-xs text-muted">
                      Belum ada peminjaman untuk pengguna ini.
                    </p>
                  ) : (
                    <ul className="mt-3 space-y-3">
                      {loans.map((loan) => {
                        const badge = loanBadge(loan);
                        const isLate = lateDays(loan.dueAt) > 0;
                        const tempoValue = isLate
                          ? lateDays(loan.dueAt)
                          : Math.max(
                              0,
                              Math.ceil(
                                (new Date(loan.dueAt).getTime() - Date.now()) / DAY_MS,
                              ),
                            );
                        return (
                          <li
                            key={loan.id}
                            className="rounded-2xl border border-line bg-cream/35 p-3.5"
                          >
                            <div className="flex flex-wrap items-start justify-between gap-2">
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span
                                    className={cn(
                                      "rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em]",
                                      badge.className,
                                    )}
                                  >
                                    {badge.label}
                                  </span>
                                  <span className="text-[10px] text-muted">
                                    #{loan.id} · {loan.bookTitle}
                                  </span>
                                </div>
                                <p className="mt-1 text-[11px] text-muted">
                                  Diajukan {formatDateShort(loan.createdAt)}
                                  {loan.pickedAt
                                    ? ` · Diambil ${formatDateShort(loan.pickedAt)}`
                                    : ""}{" "}
                                  · Tempo {formatDateShort(loan.dueAt)}
                                </p>
                              </div>
                            </div>

                            {loan.status === "menunggu" && (
                              <div className="mt-2.5 flex flex-wrap gap-2">
                                <form action={confirmPickupAction}>
                                  <input type="hidden" name="loanId" value={loan.id} />
                                  <input
                                    type="hidden"
                                    name="returnUserId"
                                    value={selected.id}
                                  />
                                  <button
                                    type="submit"
                                    className="rounded-lg bg-maroon px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-maroon-dark"
                                  >
                                    Konfirmasi diambil
                                  </button>
                                </form>
                                <form action={adminCancelLoanAction}>
                                  <input type="hidden" name="loanId" value={loan.id} />
                                  <input
                                    type="hidden"
                                    name="returnUserId"
                                    value={selected.id}
                                  />
                                  <button
                                    type="submit"
                                    className="rounded-lg border border-maroon/25 bg-white px-3 py-1.5 text-xs font-semibold text-maroon transition-colors hover:bg-maroon-soft"
                                  >
                                    Batalkan
                                  </button>
                                </form>
                              </div>
                            )}

                            {loan.status === "dipinjam" && (
                              <>
                              <div className="mt-2.5 flex flex-wrap items-end gap-2">
                                <form
                                  action={adminUpdateLoanDaysAction}
                                  className="flex items-end gap-1.5"
                                >
                                  <input type="hidden" name="loanId" value={loan.id} />
                                  <input
                                    type="hidden"
                                    name="returnUserId"
                                    value={selected.id}
                                  />
                                  <label className="block">
                                    <span className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.08em] text-muted">
                                      {isLate ? "Telat (hari)" : "Sisa tempo (hari)"}
                                    </span>
                                    <input
                                      name="days"
                                      type="number"
                                      step={1}
                                      min={-365}
                                      max={365}
                                      defaultValue={tempoValue}
                                      className={`${smallInput} w-[86px]`}
                                    />
                                  </label>
                                  <button
                                    type="submit"
                                    className="h-9 rounded-lg border border-maroon/25 bg-white px-3 text-xs font-semibold text-maroon transition-colors hover:bg-maroon-soft"
                                  >
                                    Atur tempo
                                  </button>
                                </form>

                                <form action={markReturnedAction}>
                                  <input type="hidden" name="loanId" value={loan.id} />
                                  <input
                                    type="hidden"
                                    name="returnUserId"
                                    value={selected.id}
                                  />
                                  <button
                                    type="submit"
                                    className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-maroon px-3 text-xs font-semibold text-white transition-colors hover:bg-maroon-dark"
                                  >
                                    <Undo2 className="h-3.5 w-3.5" />
                                    Tandai dikembalikan
                                  </button>
                                </form>

                                <form action={adminReportLoanAction}>
                                  <input type="hidden" name="loanId" value={loan.id} />
                                  <input type="hidden" name="kind" value="rusak" />
                                  <input
                                    type="hidden"
                                    name="returnUserId"
                                    value={selected.id}
                                  />
                                  <button
                                    type="submit"
                                    className="h-9 rounded-lg border border-line bg-white px-3 text-xs font-semibold text-ink/75 transition-colors hover:border-maroon hover:text-maroon"
                                  >
                                    Rusak
                                  </button>
                                </form>

                                <form action={adminReportLoanAction}>
                                  <input type="hidden" name="loanId" value={loan.id} />
                                  <input type="hidden" name="kind" value="hilang" />
                                  <input
                                    type="hidden"
                                    name="returnUserId"
                                    value={selected.id}
                                  />
                                  <button
                                    type="submit"
                                    className="h-9 rounded-lg border border-line bg-white px-3 text-xs font-semibold text-ink/75 transition-colors hover:border-maroon hover:text-maroon"
                                  >
                                    Hilang
                                  </button>
                                </form>
                              </div>
                              <p className="mt-2 text-[11px] leading-relaxed text-muted">
                                {isLate
                                  ? `Sedang telat ${tempoValue} hari. Angka positif = tambah hari telat, angka negatif (mis. -3) = kembalikan jadi meminjam dengan sisa 3 hari.`
                                  : `Sisa tempo ${tempoValue} hari. Angka positif = perpanjang, angka lebih kecil = percepat tempo, angka negatif (mis. -3) = jadikan telat 3 hari.`}
                              </p>
                              </>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>

                {/* DENDA */}
                <div className="px-5 py-4">
                  <h3 className="flex items-center gap-2 text-[15px] font-bold text-ink">
                    <Receipt className="h-4 w-4 text-maroon" />
                    Denda pengguna ({fines.length})
                  </h3>

                  {fines.length === 0 ? (
                    <p className="mt-2 rounded-xl bg-cream/60 px-3.5 py-3 text-xs text-muted">
                      Belum ada catatan denda.
                    </p>
                  ) : (
                    <ul className="mt-3 space-y-2.5">
                      {fines.map((fine) => {
                        const unpaid = fine.status === "unpaid";
                        const pending = fine.status === "pending";
                        const paid = fine.status === "paid";
                        const locked =
                          !paid &&
                          (fine.loanStatus === "menunggu" ||
                            fine.loanStatus === "dipinjam");
                        return (
                          <li
                            key={fine.id}
                            className="rounded-2xl border border-line bg-cream/35 p-3.5"
                          >
                            <div className="flex flex-wrap items-start justify-between gap-2">
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span
                                    className={cn(
                                      "rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em]",
                                      pending
                                        ? "bg-amber-bg text-amber-fg"
                                        : unpaid
                                          ? "bg-maroon-soft text-maroon"
                                          : "bg-green-bg text-green-fg",
                                    )}
                                  >
                                    {pending
                                      ? "Menunggu verifikasi"
                                      : unpaid
                                        ? "Belum lunas"
                                        : "Lunas"}
                                  </span>
                                  <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold text-ink/70">
                                    {fineTypeLabel(fine.type)}
                                  </span>
                                  {fine.method && (
                                    <span className="text-[10px] text-muted">
                                      via {fine.method}
                                    </span>
                                  )}
                                </div>
                                <p className="mt-1 text-[13px] font-semibold text-ink">
                                  {fine.description}
                                </p>
                                <p className="text-[11px] text-muted">
                                  Dibuat {formatDateShort(fine.createdAt)}
                                  {pending && fine.submittedAt
                                    ? ` · Diajukan ${formatDateShort(fine.submittedAt)}`
                                    : ""}
                                  {paid && fine.paidAt
                                    ? ` · Dibayar ${formatDateShort(fine.paidAt)}`
                                    : ""}{" "}
                                  · {formatRupiah(fine.amount)}
                                </p>
                                {locked && (
                                  <p className="mt-1 text-[11px] font-medium text-maroon">
                                    Buku belum dikembalikan — pelunasan denda
                                    terkunci sampai buku dikembalikan.
                                  </p>
                                )}
                              </div>
                            </div>

                            <div className="mt-2.5 flex flex-wrap items-end gap-2">
                              {!paid && (
                                <form
                                  action={adminUpdateFineAction}
                                  className="flex items-end gap-1.5"
                                >
                                  <input type="hidden" name="fineId" value={fine.id} />
                                  <input
                                    type="hidden"
                                    name="returnUserId"
                                    value={selected.id}
                                  />
                                  <input
                                    type="hidden"
                                    name="description"
                                    value={fine.description}
                                  />
                                  <label className="block">
                                    <span className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.08em] text-muted">
                                      Nominal (Rp)
                                    </span>
                                    <input
                                      name="amount"
                                      type="number"
                                      min={0}
                                      step={1000}
                                      defaultValue={fine.amount}
                                      className={`${smallInput} w-[110px]`}
                                    />
                                  </label>
                                  <button
                                    type="submit"
                                    className="h-9 rounded-lg border border-maroon/25 bg-white px-3 text-xs font-semibold text-maroon transition-colors hover:bg-maroon-soft"
                                  >
                                    Simpan nominal
                                  </button>
                                </form>
                              )}

                              {pending && (
                                <form action={adminSetFineStatusAction}>
                                  <input type="hidden" name="fineId" value={fine.id} />
                                  <input
                                    type="hidden"
                                    name="returnUserId"
                                    value={selected.id}
                                  />
                                  <input type="hidden" name="paid" value="1" />
                                  <button
                                    type="submit"
                                    disabled={locked}
                                    title={
                                      locked
                                        ? "Buku belum dikembalikan"
                                        : undefined
                                    }
                                    className="h-9 rounded-lg bg-maroon px-3 text-xs font-semibold text-white transition-colors hover:bg-maroon-dark disabled:cursor-not-allowed disabled:opacity-45"
                                  >
                                    Verifikasi lunas
                                  </button>
                                </form>
                              )}

                              <form action={adminSetFineStatusAction}>
                                <input type="hidden" name="fineId" value={fine.id} />
                                <input
                                  type="hidden"
                                  name="returnUserId"
                                  value={selected.id}
                                />
                                <input
                                  type="hidden"
                                  name="paid"
                                  value={pending ? "0" : unpaid ? "1" : "0"}
                                />
                                <button
                                  type="submit"
                                  disabled={unpaid && locked}
                                  title={
                                    unpaid && locked
                                      ? "Buku belum dikembalikan"
                                      : undefined
                                  }
                                  className="h-9 rounded-lg border border-maroon/25 bg-white px-3 text-xs font-semibold text-maroon transition-colors hover:bg-maroon-soft disabled:cursor-not-allowed disabled:opacity-45"
                                >
                                  {pending
                                    ? "Tolak pembayaran"
                                    : unpaid
                                      ? locked
                                        ? "Tandai lunas (terkunci)"
                                        : "Tandai lunas"
                                      : "Tandai belum lunas"}
                                </button>
                              </form>

                              <form action={adminDeleteFineAction}>
                                <input type="hidden" name="fineId" value={fine.id} />
                                <input
                                  type="hidden"
                                  name="returnUserId"
                                  value={selected.id}
                                />
                                <button
                                  type="submit"
                                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line bg-white px-3 text-xs font-semibold text-muted transition-colors hover:border-maroon hover:text-maroon"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                  Hapus
                                </button>
                              </form>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  )}

                  <form
                    action={adminAddFineAction}
                    className="mt-4 rounded-2xl border border-dashed border-maroon/30 bg-cream/40 p-3.5"
                  >
                    <input type="hidden" name="returnUserId" value={selected.id} />
                    <p className="text-[13px] font-bold text-ink">Tambah denda manual</p>
                    <div className="mt-2.5 grid gap-2.5 sm:grid-cols-[130px_120px_minmax(0,1fr)_auto]">
                      <select
                        name="type"
                        defaultValue="terlambat"
                        aria-label="Jenis denda"
                        className={`${smallInput} h-10 text-sm`}
                      >
                        <option value="terlambat">Terlambat</option>
                        <option value="rusak">Buku rusak</option>
                        <option value="hilang">Buku hilang</option>
                      </select>
                      <input
                        name="amount"
                        type="number"
                        min={0}
                        step={1000}
                        required
                        placeholder="Nominal"
                        aria-label="Nominal denda"
                        className={`${smallInput} h-10 text-sm`}
                      />
                      <input
                        name="description"
                        placeholder="Keterangan (opsional)"
                        aria-label="Keterangan denda"
                        className={`${smallInput} h-10 text-sm`}
                      />
                      <button
                        type="submit"
                        className="h-10 rounded-xl bg-maroon px-4 text-sm font-semibold text-white transition-colors hover:bg-maroon-dark"
                      >
                        Tambah denda
                      </button>
                    </div>
                  </form>
                </div>
              </section>
            </>
          ) : (
            <section className="rounded-[24px] border border-dashed border-line bg-white/70 px-6 py-10 text-center">
              <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-maroon-soft text-maroon">
                <Users className="h-5 w-5" />
              </span>
              <h2 className="mt-3 text-[17px] font-bold text-ink">
                Pilih pengguna dulu
              </h2>
              <p className="mx-auto mt-1 max-w-sm text-[13px] leading-relaxed text-muted">
                Klik salah satu kartu pengguna di atas untuk membuka detail
                pinjaman, mengatur lama pinjam, tempo, dan denda khusus pengguna
                itu.
              </p>
            </section>
          )}

          {/* KOLEKSI */}
          <section className="overflow-hidden rounded-[24px] border border-line bg-white shadow-[0_10px_28px_-24px_rgba(60,40,20,0.5)]">
            <div className="flex items-center gap-2.5 border-b border-line px-5 py-4">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-maroon-soft text-maroon">
                <BookCopy className="h-4 w-4" />
              </span>
              <div>
                <h2 className="text-[17px] font-bold text-ink">Daftar koleksi</h2>
                <p className="text-xs text-muted">
                  {books.length} judul terdaftar di database lokal.
                </p>
              </div>
            </div>

            <ul className="divide-y divide-line">
              {books.map((book) => (
                <li
                  key={book.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={cn(
                          "rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.1em]",
                          book.type === "jurnal"
                            ? "bg-blue-bg text-blue-fg"
                            : "bg-maroon-soft text-maroon",
                        )}
                      >
                        {book.type === "jurnal" ? "Jurnal" : "Buku"}
                      </span>
                      <span className="text-[11px] text-muted">
                        {book.floor} · {book.shelf}
                        {book.type === "jurnal" && book.sinta
                          ? ` · SINTA ${book.sinta}`
                          : ""}
                      </span>
                    </div>
                    <p className="mt-1 text-[14px] font-semibold leading-snug text-ink">
                      {book.title}
                    </p>
                    <p className="text-xs text-muted">
                      {book.author}
                      {book.type === "buku" && book.year ? ` · ${book.year}` : ""}
                    </p>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <span
                      className={cn(
                        "text-xs font-bold",
                        book.available > 1
                          ? "text-green-fg"
                          : book.available === 1
                            ? "text-amber-fg"
                            : "text-maroon",
                      )}
                      title={
                        book.available === 1
                          ? "Tersisa 1 eksemplar — cadangan perpustakaan, tidak dapat dipinjam"
                          : book.available === 0
                            ? "Semua eksemplar sedang dipinjam"
                            : undefined
                      }
                    >
                      {book.available}/{book.stock}
                    </span>
                    <form action={adminAddStockAction}>
                      <input type="hidden" name="bookId" value={book.id} />
                      <input type="hidden" name="delta" value={1} />
                      {selected && (
                        <input type="hidden" name="returnUserId" value={selected.id} />
                      )}
                      <button
                        type="submit"
                        title="Tambah 1 stok"
                        className="h-9 rounded-xl border border-maroon/25 bg-white px-2.5 text-xs font-semibold text-maroon transition-colors hover:bg-maroon-soft"
                      >
                        + Stok
                      </button>
                    </form>
                    <Link
                      href={`/katalog/${book.id}`}
                      aria-label={`Lihat ${book.title}`}
                      className="flex h-9 w-9 items-center justify-center rounded-xl border border-line text-muted transition-colors hover:border-maroon hover:text-maroon"
                    >
                      <ExternalLink className="h-4 w-4" />
                    </Link>
                    <AdminEditBookButton
                      book={{
                        id: book.id,
                        title: book.title,
                        author: book.author,
                        publisher: book.publisher,
                        year: book.year,
                        type: book.type,
                        description: book.description,
                        floor: book.floor,
                        shelf: book.shelf,
                        stock: book.stock,
                        sinta: book.sinta,
                        coverUrl: resolveCover(book),
                      }}
                      minStock={book.stock - book.available + 1}
                    />
                    <form action={deleteBookAction}>
                      <input type="hidden" name="bookId" value={book.id} />
                      <button
                        type="submit"
                        aria-label={`Hapus ${book.title}`}
                        title="Hapus koleksi"
                        className="flex h-9 w-9 items-center justify-center rounded-xl border border-line text-muted transition-colors hover:border-maroon hover:bg-maroon hover:text-white"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </form>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        </div>

        {/* ASIDE */}
        <aside className="space-y-4 lg:sticky lg:top-6">
          <div className="rounded-[24px] border border-line bg-white p-5 shadow-[0_10px_28px_-24px_rgba(60,40,20,0.5)]">
            <h2 className="text-[18px] font-bold text-ink">Tambah koleksi</h2>
            <p className="mt-0.5 text-xs text-muted">
              Buku atau artikel jurnal baru.
            </p>
            <div className="mt-4">
              <AdminAddBookForm />
            </div>
          </div>

          <div className="rounded-[24px] border border-maroon/10 bg-white p-5 text-sm">
            <div className="flex items-center gap-2 font-bold text-ink">
              <Database className="h-4 w-4 text-maroon" />
              Database lokal
            </div>
            <p className="mt-2 text-[13px] leading-relaxed text-muted">
              Data tersimpan di{" "}
              <code className="rounded bg-cream px-1.5 py-0.5 text-xs">
                data/perpustakaan.db
              </code>{" "}
              (SQLite). Reset ke data awal dengan{" "}
              <code className="rounded bg-cream px-1.5 py-0.5 text-xs">
                pnpm db:reset
              </code>
              .
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
