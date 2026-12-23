import Link from "next/link";
import { BookOpen } from "lucide-react";

export default function NotFound() {
  return (
    <section className="container-page flex flex-col items-center justify-center py-24 text-center sm:py-32">
      <span className="flex h-16 w-16 items-center justify-center rounded-3xl bg-forest-900 text-gold-400">
        <BookOpen className="h-7 w-7" />
      </span>
      <p className="mt-6 font-display text-6xl font-semibold text-forest-950">404</p>
      <h1 className="mt-2 font-display text-2xl font-semibold text-forest-950 sm:text-3xl">
        Halaman tidak ada di rak kami
      </h1>
      <p className="mt-3 max-w-md text-sm leading-relaxed text-muted">
        Koleksi atau halaman yang Anda cari tidak ditemukan. Mungkin sudah dipindahkan
        atau tautannya salah ketik.
      </p>
      <div className="mt-7 flex flex-wrap justify-center gap-3">
        <Link
          href="/"
          className="rounded-full bg-forest-900 px-5 py-2.5 text-sm font-bold text-cream transition-colors hover:bg-forest-700"
        >
          Kembali ke beranda
        </Link>
        <Link
          href="/katalog"
          className="rounded-full border border-forest-900/15 px-5 py-2.5 text-sm font-semibold text-forest-900 transition-colors hover:bg-white"
        >
          Buka katalog
        </Link>
      </div>
    </section>
  );
}
