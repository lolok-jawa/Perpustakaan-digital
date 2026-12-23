import type { Metadata } from "next";
import { redirect } from "next/navigation";
import LoginForm from "@/components/LoginForm";
import { getSessionUser } from "@/lib/auth";
import { DEMO_STUDENT } from "@/lib/seed";

export const metadata: Metadata = {
  title: "Masuk",
};

type Search = Record<string, string | string[] | undefined>;

function pick(value: string | string[] | undefined): string {
  return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<Search>;
}) {
  const user = await getSessionUser();
  if (user) redirect(user.role === "admin" ? "/admin" : "/");

  const sp = await searchParams;
  const nextRaw = pick(sp.next);
  const next =
    nextRaw.startsWith("/") && !nextRaw.startsWith("//") ? nextRaw : "";

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-[440px] flex-col bg-maroon px-7 pb-10 shadow-[0_0_70px_rgba(60,40,20,0.18)]">
      <h1 className="pt-[24vh] text-[34px] font-bold leading-[1.18] tracking-tight text-white">
        Perpustakaan
        <br />
        UIN Suka
      </h1>

      <div className="mt-12 rounded-[28px] bg-white p-4 shadow-[0_20px_45px_-20px_rgba(0,0,0,0.5)]">
        <LoginForm next={next} />
      </div>

      <div className="mt-auto pt-10 text-center text-[12px] leading-relaxed text-white/70">
        <p className="font-semibold uppercase tracking-[0.16em] text-white/50">
          Akun demo
        </p>
        <p className="mt-1.5">
          Mahasiswa — NIM <span className="font-semibold text-white/90">{DEMO_STUDENT.username}</span>{" "}
          · password <span className="font-semibold text-white/90">{DEMO_STUDENT.password}</span>
        </p>
      </div>
    </div>
  );
}
