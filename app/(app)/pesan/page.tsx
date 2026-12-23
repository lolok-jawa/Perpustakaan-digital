import type { Metadata } from "next";
import PesanClient, { type PesanItem } from "@/components/PesanClient";
import { requireUser } from "@/lib/auth";
import { listFines, listLoansForUser } from "@/lib/db";
import {
  FINE_PER_DAY,
  dayLabel,
  formatDateShort,
  formatRupiah,
  lateDays,
} from "@/lib/format";
import type { Loan } from "@/lib/types";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Pesan",
};

function buildItems(loans: Loan[], now = new Date()): PesanItem[] {
  const items: PesanItem[] = [];
  let hasActive = false;

  for (const loan of loans) {
    const base = { loanId: loan.id, bookTitle: loan.bookTitle };

    if (loan.status === "menunggu") {
      items.push({
        ...base,
        id: `loan-${loan.id}`,
        pills: [{ label: "Menunggu diambil", tone: "amber" }],
        heading: loan.bookTitle,
        body: `Diajukan ${dayLabel(loan.createdAt, now)}, ${formatDateShort(loan.createdAt)}. Ambil di perpustakaan sebelum pukul 17.00. Lewat pukul 17.00, pinjaman otomatis batal dan stok dikembalikan.`,
        action: "cancel",
      });
      continue;
    }

    if (loan.status === "batal_otomatis") {
      items.push({
        ...base,
        id: `loan-${loan.id}`,
        pills: [{ label: "Batal otomatis", tone: "pink" }],
        heading: loan.bookTitle,
        body: `${formatDateShort(loan.pickupDeadline)}: tidak diambil sampai pukul 17.00. Stok dikembalikan.`,
      });
      continue;
    }

    if (loan.status === "dibatalkan") {
      items.push({
        ...base,
        id: `loan-${loan.id}`,
        pills: [{ label: "Dibatalkan", tone: "pink" }],
        heading: loan.bookTitle,
        body: "Pinjaman dibatalkan oleh Anda. Stok sudah dikembalikan.",
      });
      continue;
    }

    if (loan.status === "dipinjam") {
      hasActive = true;
      const days = lateDays(loan.dueAt, now.getTime());
      if (days > 0) {
        const amount = days * FINE_PER_DAY;
        items.push({
          ...base,
          id: `loan-${loan.id}`,
          pills: [
            { label: "Terlambat", tone: "pink" },
            { label: `Denda ${formatRupiah(amount)}`, tone: "pink" },
          ],
          heading: loan.bookTitle,
          body: `Terlambat ${days} hari · Denda ${formatRupiah(amount)} (Rp 1.000/hari). Segera kembalikan ke perpustakaan. Jika buku rusak atau hilang, laporkan lewat tombol di bawah.`,
          action: "report",
        });
      } else {
        items.push({
          ...base,
          id: `loan-${loan.id}`,
          pills: [{ label: "Peminjaman berhasil", tone: "green" }],
          heading: loan.bookTitle,
          body: `Kembalikan paling lambat ${formatDateShort(loan.dueAt)} (5 hari setelah diambil). Terlambat dikenai denda Rp 1.000/hari.`,
        });
      }
      continue;
    }

    if (loan.status === "dikembalikan") {
      items.push({
        ...base,
        id: `loan-${loan.id}`,
        pills: [{ label: "Dikembalikan", tone: "green" }],
        heading: loan.bookTitle,
        body: `Dikembalikan pada ${formatDateShort(loan.returnedAt ?? loan.closedAt ?? loan.dueAt)}. Terima kasih sudah mengembalikan tepat waktu.`,
      });
      continue;
    }

    if (loan.status === "rusak" || loan.status === "hilang") {
      items.push({
        ...base,
        id: `loan-${loan.id}`,
        pills: [
          {
            label: loan.status === "rusak" ? "Buku rusak" : "Buku hilang",
            tone: "pink",
          },
        ],
        heading: loan.bookTitle,
        body:
          loan.status === "rusak"
            ? "Laporan buku rusak diterima. Biaya perbaikan ditambahkan ke total denda di halaman profil."
            : "Laporan buku hilang diterima. Ganti rugi ditambahkan ke total denda di halaman profil.",
      });
    }
  }

  if (hasActive) {
    items.push({
      id: "reminder",
      loanId: 0,
      bookTitle: "",
      pills: [{ label: "Pengingat", tone: "green" }],
      heading: "Jatuh tempo pengembalian",
      body: "Kembalikan maksimal 5 hari setelah diambil. Terlambat dikenai denda.",
    });
  }

  return items;
}

export default async function PesanPage() {
  const user = await requireUser();
  const loans = listLoansForUser(user.id);
  listFines(user.id);
  const items = buildItems(loans);

  return (
    <div className="pb-28">
      <header className="bg-maroon px-5 pb-5 pt-12 text-white">
        <h1 className="text-[22px] font-semibold tracking-tight">Pesan</h1>
      </header>

      <div className="px-5 pt-5">
        <PesanClient items={items} />
      </div>
    </div>
  );
}
