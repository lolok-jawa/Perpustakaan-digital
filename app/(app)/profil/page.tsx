import type { Metadata } from "next";
import ProfilClient from "@/components/ProfilClient";
import { requireUser } from "@/lib/auth";
import { fineNeedsReturnedBook, listFines } from "@/lib/db";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Profil",
};

export default async function ProfilPage() {
  const user = await requireUser();
  const fines = listFines(user.id);
  const unpaid = fines.filter((fine) => fine.status === "unpaid");
  const pending = fines.filter((fine) => fine.status === "pending");
  const blocked = unpaid.filter((fine) =>
    fineNeedsReturnedBook(fine.loanId, fine.loanStatus),
  );
  const outstanding = [...unpaid, ...pending];
  const totalDenda = outstanding.reduce((sum, fine) => sum + fine.amount, 0);
  const pendingTotal = pending.reduce((sum, fine) => sum + fine.amount, 0);
  const payableTotal =
    blocked.length > 0
      ? 0
      : unpaid.reduce((sum, fine) => sum + fine.amount, 0);
  const blockedReason =
    blocked.length > 0
      ? "Buku belum dikembalikan. Kembalikan buku terlebih dahulu sebelum melunasi denda."
      : null;
  const dendaDesc =
    outstanding.length > 0
      ? outstanding[0].description +
        (outstanding.length > 1 ? ` (+${outstanding.length - 1} denda lain)` : "")
      : "";

  return (
    <ProfilClient
      name={user.name}
      nim={user.nim}
      prodi={user.prodi}
      campus={user.campus}
      totalDenda={totalDenda}
      payableTotal={payableTotal}
      pendingTotal={pendingTotal}
      blockedReason={blockedReason}
      dendaDesc={dendaDesc}
    />
  );
}
