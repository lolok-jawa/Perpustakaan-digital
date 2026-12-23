import Link from "next/link";
import { Search } from "lucide-react";
import BookCover from "@/components/BookCover";
import { FilterGlyph } from "@/components/icons";
import { requireUser } from "@/lib/auth";
import { listBooks } from "@/lib/db";

export default async function HomePage() {
  await requireUser();
  const books = listBooks({ type: "buku" });
  const journals = listBooks({ type: "jurnal" });

  return (
    <div className="pb-28">
      <header className="rounded-b-[30px] bg-maroon px-5 pb-6 pt-12 text-white">
        <h1 className="text-[26px] font-bold tracking-tight">
          Perpustakaan UIN Suka
        </h1>

        <form action="/pencarian" method="get" className="mt-5 flex items-center gap-3">
          <label className="flex h-[54px] min-w-0 flex-1 items-center gap-3 rounded-2xl bg-white px-4">
            <Search className="h-5 w-5 shrink-0 text-[#8a8580]" strokeWidth={2.2} />
            <input
              type="search"
              name="q"
              placeholder="Cari judul, penulis, atau topik"
              aria-label="Cari koleksi"
              className="min-w-0 flex-1 bg-transparent text-[15px] text-ink outline-none placeholder:text-[#8c8680]"
            />
          </label>
          <button
            type="submit"
            name="filter"
            value="1"
            aria-label="Buka filter pencarian"
            className="flex h-[54px] w-[54px] shrink-0 items-center justify-center rounded-2xl border border-white/40 text-white transition-colors hover:bg-white/10 active:scale-95"
          >
            <FilterGlyph className="h-6 w-6" />
          </button>
        </form>
      </header>

      <section className="pt-6">
        <h2 className="px-5 text-[20px] font-bold tracking-tight text-ink">
          Buku Terbaru
        </h2>
        <div className="hide-scrollbar mt-4 flex gap-4 overflow-x-auto px-5 pb-2">
          {books.map((book) => (
            <Link
              key={book.id}
              href={`/katalog/${book.id}`}
              className="w-[150px] shrink-0 active:scale-[0.98] transition-transform"
            >
              <BookCover book={book} className="w-full rounded-[18px]" />
              <p className="mt-3 line-clamp-2 text-[15px] font-semibold leading-snug text-ink">
                {book.title}
              </p>
            </Link>
          ))}
        </div>
      </section>

      <section className="pt-8">
        <h2 className="px-5 text-[20px] font-bold tracking-tight text-ink">
          Jurnal
        </h2>
        <div className="hide-scrollbar mt-4 flex gap-4 overflow-x-auto px-5 pb-2">
          {journals.map((journal) => (
            <Link
              key={journal.id}
              href={`/katalog/${journal.id}`}
              className="w-[150px] shrink-0 active:scale-[0.98] transition-transform"
            >
              <BookCover book={journal} className="w-full rounded-[18px]" />
              <p className="mt-3 line-clamp-2 text-[15px] font-semibold leading-snug text-ink">
                {journal.title}
                {journal.sinta ? ` · SINTA ${journal.sinta}` : ""}
              </p>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
