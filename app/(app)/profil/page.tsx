import type { Metadata } from "next";
import ProfilClient from "@/components/ProfilClient";
import { requireUser } from "@/lib/auth";
import { listFines } from "@/lib/db";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Profil",
};

export default async function ProfilPage() {
  const user = await requireUser();
  const fines = listFines(user.id);
  const unpaid = fines.filter((fine) => fine.status === "unpaid");
  const totalDenda = unpaid.reduce((sum, fine) => sum + fine.amount, 0);
  const dendaDesc =
    unpaid.length > 0
      ? unpaid[0].description +
        (unpaid.length > 1 ? ` (+${unpaid.length - 1} denda lain)` : "")
      : "";

  return (
    <ProfilClient
      name={user.name}
      nim={user.nim}
      prodi={user.prodi}
      campus={user.campus}
      totalDenda={totalDenda}
      dendaDesc={dendaDesc}
    />
  );
}
